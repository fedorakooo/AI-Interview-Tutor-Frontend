import type { components } from "../../src/lib/contracts/platform-core";
import type { Answer } from "./organization";

type Schemas = components["schemas"];
type Quiz = Schemas["QuizResponse"];
type Question = Schemas["QuestionResponse"];
type Attempt = Schemas["AttemptResponse"];

const NOW = "2026-12-01T10:00:00Z";
const OLD = "2026-06-01T10:00:00Z";
const LATER = "2026-12-04T10:00:00Z";
export const QUIZ = "44444444-4444-4444-8444-444444444444";
const INTERVIEW = "33333333-3333-4333-8333-333333333333";

type Solution = Schemas["SolutionResponse"];
const createSolution = (changes: Partial<Solution>): Solution => ({
  correct_choice_ids: [],
  reference_answer: null,
  explanation: null,
  ...changes,
});
const SOLUTIONS: Record<string, Solution> = {
  single: createSolution({ correct_choice_ids: ["a"], explanation: "A B-tree keeps the keys in order." }),
  multiple: createSolution({ correct_choice_ids: ["a", "c"], explanation: "Both read less data." }),
  open: createSolution({ reference_answer: "Every write must update the index too." }),
  card: createSolution({ reference_answer: "It holds every column that the query needs." }),
};

/** The knowledge profile, the adaptive interview and the quizzes of one person. */
export class FakeLearning {
  refusal: Schemas["Refusal"] | null = null;
  hasSkills = true;
  /** The model needs time, so a quiz and a check of an answer wait for these switches. */
  isQuizReady = true;
  failure: Schemas["QuizFailure"] | null = null;
  isCheckReady = true;
  isCheckFailing = false;
  quizLimit = 3;
  usedQuizzes = 0;
  isCardDue = false;
  isAdaptiveStarted = false;
  private quiz: Quiz | null = null;

  answer(method: string, path: string, body: unknown): Answer | null {
    const attempt = /^POST \/quizzes\/[^/]+\/questions\/([^/]+)\/attempts$/.exec(`${method} ${path}`);
    if (attempt) return this.answerQuestion(attempt[1] ?? "", body as Schemas["AnswerRequest"]);
    if (method === "PUT" && path.endsWith("/rating")) {
      return this.rate((body as Schemas["RatingRequest"]).rating);
    }
    switch (`${method} ${path}`) {
      case "GET /knowledge-profile":
        return [200, { skills: this.hasSkills ? buildSkills() : [] }];
      case "GET /adaptive-interview":
        return [
          200,
          {
            is_available: this.refusal === null,
            refusal: this.refusal,
            topics: this.refusal ? [] : buildReasons(),
          } satisfies Schemas["AdaptiveInterviewResponse"],
        ];
      case "POST /adaptive-interview":
        if (this.refusal) {
          return [
            409,
            { code: "ADAPTIVE_INTERVIEW_UNAVAILABLE", detail: "Unavailable", reason: this.refusal },
          ];
        }
        this.isAdaptiveStarted = true;
        return [201, this.buildAdaptiveDraft(body as Schemas["AdaptiveInterviewRequest"])];
      case `GET /interview-sessions/${INTERVIEW}/topic-reasons`:
        return [200, { reasons: this.isAdaptiveStarted ? buildReasons() : [] }];
      case "GET /quiz-options":
        return [
          200,
          {
            is_available: this.usedQuizzes < this.quizLimit,
            weak_topics: buildWeakTopics(),
          } satisfies Schemas["QuizOptionsResponse"],
        ];
      case "GET /quiz-reviews":
        return [200, { items: this.listDueCards() }];
      case "GET /quizzes": {
        const quiz = this.readQuiz();
        return [200, { items: quiz ? [quiz] : [], next_cursor: null }];
      }
      case "POST /quizzes":
        if (this.usedQuizzes >= this.quizLimit) {
          return [409, { code: "QUIZ_LIMIT_EXCEEDED", detail: "Every quiz of the period is used" }];
        }
        this.usedQuizzes += 1;
        this.createQuiz(body as Schemas["QuizRequest"]);
        return [202, this.readQuiz()];
      case `GET /quizzes/${QUIZ}`:
        return this.quiz ? [200, this.readQuiz()] : [404, { code: "QUIZ_NOT_FOUND", detail: "No" }];
      case `DELETE /quizzes/${QUIZ}`:
        this.quiz = null;
        return [204, null];
    }
    return null;
  }

  createQuiz({ topic, level, language }: Schemas["QuizRequest"]): void {
    const typed = "title" in topic;
    this.quiz = {
      id: QUIZ,
      status: "generating",
      failure: null,
      topic: {
        title: typed ? topic.title : "Indexes in PostgreSQL",
        session_id: typed ? null : topic.session_id,
        topic_id: typed ? null : topic.topic_id,
        template_id: typed ? null : "template",
      },
      level,
      language,
      created_at: NOW,
      questions: [],
      result: { total: 0, answered: 0, correct: 0, is_finished: false },
      recheck: null,
    };
  }

  private readQuiz(): Quiz | null {
    const { quiz } = this;
    if (!quiz) return null;
    if (this.failure) return { ...quiz, status: "failed", failure: this.failure };
    if (!this.isQuizReady) return quiz;
    if (quiz.questions.length === 0) quiz.questions = buildQuestions();
    if (this.isCheckReady) quiz.questions.forEach((question) => this.finishCheck(question));

    const card = quiz.questions.find(({ type }) => type === "flashcard");
    if (this.isCardDue && card?.review_at === LATER) {
      Object.assign(card, { can_answer: true, solution: null, review_at: NOW });
    }
    const firsts = quiz.questions.map(({ attempts }) =>
      attempts.find(({ is_correct: isCorrect }) => isCorrect !== null),
    );
    const answered = firsts.filter(Boolean).length;
    const isFinished = answered === quiz.questions.length;
    return {
      ...quiz,
      status: "ready",
      result: {
        total: quiz.questions.length,
        answered,
        correct: firsts.filter((attempt) => attempt?.is_correct).length,
        is_finished: isFinished,
      },
      recheck: isFinished
        ? {
            title: quiz.topic.title,
            topic_id: quiz.topic.topic_id,
            template_id: quiz.topic.template_id,
          }
        : null,
    };
  }

  private answerQuestion(id: string, { choice_ids: choiceIds = [], text }: Schemas["AnswerRequest"]): Answer {
    const question = this.quiz?.questions.find((item) => item.id === id);
    if (!question?.can_answer) {
      return [409, { code: "QUIZ_ANSWER_NOT_EXPECTED", detail: "Not expected" }];
    }
    const attempt: Attempt = {
      id: `attempt-${question.attempts.length + 1}`,
      status: "graded",
      choice_ids: choiceIds,
      text: text ?? null,
      rating: null,
      score: null,
      is_correct: null,
      feedback: null,
      missed_points: [],
      created_at: NOW,
    };
    question.attempts.push(attempt);
    question.can_answer = false;
    if (question.type === "open_question") {
      attempt.status = "checking";
      return [202, { question }];
    }
    question.solution = SOLUTIONS[id] ?? null;
    if (question.type === "flashcard") {
      attempt.status = "awaiting_rating";
    } else {
      const right = question.solution?.correct_choice_ids ?? [];
      attempt.is_correct = [...choiceIds].sort().join() === [...right].sort().join();
      attempt.score = attempt.is_correct ? 10 : 0;
    }
    return [200, { question }];
  }

  private finishCheck(question: Question): void {
    const attempt = question.attempts.at(-1);
    if (attempt?.status !== "checking") return;
    if (this.isCheckFailing) {
      attempt.status = "failed";
      question.can_answer = true;
      return;
    }
    Object.assign(attempt, {
      status: "graded",
      score: 5,
      is_correct: false,
      feedback: "You named the disk space.",
      missed_points: ["Slower writes"],
    } satisfies Partial<Attempt>);
    question.solution = SOLUTIONS.open ?? null;
  }

  private rate(rating: Schemas["FlashcardRating"]): Answer {
    const card = this.quiz?.questions.find(({ type }) => type === "flashcard");
    const attempt = card?.attempts.at(-1);
    if (!card || attempt?.status !== "awaiting_rating") {
      return [409, { code: "QUIZ_ATTEMPT_NOT_RATEABLE", detail: "Not rateable" }];
    }
    const isCorrect = rating !== "again";
    Object.assign(attempt, { status: "graded", rating, score: 7, is_correct: isCorrect });
    card.review_at = LATER;
    this.isCardDue = false;
    return [200, { question: card }];
  }

  private listDueCards(): Schemas["DueFlashcardResponse"][] {
    const card = this.readQuiz()?.questions.find(({ type }) => type === "flashcard");
    return card && this.isCardDue && card.can_answer && card.review_at
      ? [{ quiz_id: QUIZ, question_id: card.id, prompt: card.prompt, review_at: card.review_at }]
      : [];
  }

  private buildAdaptiveDraft({
    level,
    language,
  }: Schemas["AdaptiveInterviewRequest"]): Schemas["AdaptiveInterviewDraftResponse"] {
    return {
      draft: {
        id: "draft",
        title: "Work on your gaps",
        topics: buildReasons().map(({ topic_id: id, name }) => ({
          id,
          skill: name,
          required: false,
          weight: 1,
        })),
        level,
        language,
        duration_minutes: 30,
        cv_policy: "none",
        expires_at: "2026-12-02T10:00:00Z",
      },
      reasons: buildReasons(),
    };
  }
}

function buildReasons(): Schemas["ChosenTopicReason"][] {
  return [
    { topic_id: "indexes", skill_key: "indexes", name: "Indexes in PostgreSQL", reason: "weak", level: "weak", score: 30, checked_at: NOW },
    { topic_id: "queues", skill_key: "queues", name: "Message queues", reason: "outdated", level: "strong", score: 85, checked_at: OLD },
    { topic_id: "testing", skill_key: "testing", name: "Testing", reason: "not_assessed", level: "not_assessed", score: null, checked_at: null },
  ];
}

function buildSkills(): Schemas["SkillResponse"][] {
  const evidence = {
    session_id: INTERVIEW,
    topic_id: "indexes",
    title: "Relational databases",
    result: "weak",
    is_assisted: false,
    source: "system_template",
    interview_level: "middle",
    checked_at: NOW,
  } as const;
  return [
    {
      key: "indexes",
      name: "Indexes in PostgreSQL",
      level: "weak",
      score: 30,
      change: "declined",
      gap: "weak",
      is_outdated: false,
      checked_at: NOW,
      evidence: [
        { ...evidence, session_id: "older", result: "adequate", checked_at: OLD },
        { ...evidence, is_assisted: true },
      ],
    },
    {
      key: "queues",
      name: "Message queues",
      level: "strong",
      score: 85,
      change: null,
      gap: "outdated",
      is_outdated: true,
      checked_at: OLD,
      evidence: [
        { ...evidence, topic_id: "queues", title: "Queues", result: "strong", source: "generated", checked_at: OLD },
      ],
    },
    {
      key: "testing",
      name: "Testing",
      level: "not_assessed",
      score: null,
      change: null,
      gap: "not_assessed",
      is_outdated: false,
      checked_at: null,
      evidence: [
        { ...evidence, topic_id: "testing", title: "Testing", result: "not_assessed" },
      ],
    },
    {
      key: "concurrency",
      name: "Concurrency",
      level: "adequate",
      score: 65,
      change: "improved",
      gap: null,
      is_outdated: false,
      checked_at: NOW,
      evidence: [{ ...evidence, topic_id: "concurrency", title: "Concurrency", result: "adequate" }],
    },
  ];
}

function buildWeakTopics(): Schemas["WeakTopicResponse"][] {
  return [
    {
      session_id: INTERVIEW,
      topic_id: "indexes",
      template_id: "template",
      title: "Indexes in PostgreSQL",
      level: "middle",
      is_recurring: true,
    },
    {
      session_id: INTERVIEW,
      topic_id: "sql",
      template_id: "template",
      title: "SQL",
      level: "middle",
      is_recurring: false,
    },
  ];
}

function buildQuestions(): Question[] {
  const base = {
    quiz_id: QUIZ,
    choices: [],
    can_answer: true,
    review_at: null,
    solution: null,
    attempts: [],
  };
  const buildChoices = (...texts: string[]) => texts.map((text, index) => ({ id: "abcd"[index] ?? "", text }));
  return [
    {
      ...base,
      attempts: [],
      id: "single",
      position: 1,
      type: "single_choice",
      prompt: "Which index does PostgreSQL create by default?",
      choices: buildChoices("B-tree", "Hash", "GIN"),
    },
    {
      ...base,
      attempts: [],
      id: "multiple",
      position: 2,
      type: "multiple_choice",
      prompt: "What can make a query read fewer rows?",
      choices: buildChoices("An index on the filter", "SELECT *", "A partial index"),
    },
    {
      ...base,
      attempts: [],
      id: "open",
      position: 3,
      type: "open_question",
      prompt: "What does an extra index cost?",
    },
    {
      ...base,
      attempts: [],
      id: "card",
      position: 4,
      type: "flashcard",
      prompt: "What is a covering index?",
    },
  ];
}
