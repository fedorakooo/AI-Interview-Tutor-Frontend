import type { TemplateContent, TemplateTopic } from "@/lib/api/templates";
import type { TranslationKey } from "@/lib/i18n/dictionaries";

export const MAX_TOPICS = 10;
export const MAX_QUESTIONS = 30;
export const MAX_CUSTOM_QUESTIONS = 20;
const MAX_LINES = 10;
const MAX_LINE_LENGTH = 300;

type Snapshot = TemplateContent["template"];

/** The results of a topic are compared by its id, so a new topic never takes the id of a deleted one. */
function createTopic(weight: number, required: boolean): TemplateTopic {
  return {
    id: `topic_${crypto.randomUUID().replaceAll("-", "")}`,
    skill: "",
    required,
    weight,
    what_to_learn: "",
    guidance: "",
    method: "questions",
    min_evidence: 1,
    max_questions: 3,
  };
}

export function createContent(options: Pick<Snapshot, "level" | "language">): TemplateContent {
  return {
    title: "",
    description: "",
    template: {
      ...options,
      schema_version: 3,
      duration_minutes: 30,
      mode: "technical",
      question_count: 10,
      cv_policy: "optional",
      topics: [createTopic(100, true)],
    },
  };
}

export function totalWeight(topics: TemplateTopic[]): number {
  return topics.reduce((sum, { weight }) => sum + (Number.isFinite(weight) ? weight : 0), 0);
}

/** Give every topic the same weight. The first topics take the rest of the division. */
export function shareEvenly(topics: TemplateTopic[]): TemplateTopic[] {
  const share = Math.floor(100 / topics.length);
  const rest = 100 - share * topics.length;
  return topics.map((topic, index) => ({ ...topic, weight: share + (index < rest ? 1 : 0) }));
}

export function addTopic(template: Snapshot): Snapshot {
  const free = 100 - totalWeight(template.topics);
  return { ...template, topics: [...template.topics, createTopic(Math.max(free, 1), false)] };
}

export function changeTopic(
  template: Snapshot,
  id: string,
  changes: Partial<Omit<TemplateTopic, "id">>,
): Snapshot {
  return {
    ...template,
    topics: template.topics.map((topic) => (topic.id === id ? { ...topic, ...changes } : topic)),
  };
}

/** The questions of a topic go with it, because a question must belong to a topic. */
export function removeTopic(template: Snapshot, id: string): Snapshot {
  return {
    ...template,
    topics: template.topics.filter((topic) => topic.id !== id),
    custom_questions: template.custom_questions?.filter(({ focus_id }) => focus_id !== id),
  };
}

const cleanLines = (lines: string[] | undefined) =>
  (lines ?? []).map((line) => line.trim()).filter(Boolean);

/** What goes to the Backend. While a person types, the lists can hold empty lines. */
export function cleanContent({ title, description, template }: TemplateContent): TemplateContent {
  return {
    title: title.trim(),
    description: description.trim(),
    template: {
      ...template,
      skip: cleanLines(template.skip),
      topics: template.topics.map((topic) => ({
        ...topic,
        skill: topic.skill.trim(),
        must_cover: cleanLines(topic.must_cover),
        strong_signals: cleanLines(topic.strong_signals),
        weak_signals: cleanLines(topic.weak_signals),
      })),
      custom_questions: (template.custom_questions ?? []).map((question) => ({
        ...question,
        text: question.text.trim(),
        reference_answer: question.reference_answer?.trim() || null,
      })),
    },
  };
}

const isWholeWithin = (value: number, highest: number) =>
  Number.isInteger(value) && value >= 1 && value <= highest;

/** The same rules as in the Backend, whose answer does not name the wrong field in the language of the person. */
export function findProblems(content: TemplateContent): TranslationKey[] {
  const { title, template } = cleanContent(content);
  const { topics, custom_questions: questions = [] } = template;
  const lists = topics.flatMap(({ must_cover = [], strong_signals = [], weak_signals = [] }) => [
    must_cover,
    strong_signals,
    weak_signals,
  ]);
  const checks: [boolean, TranslationKey][] = [
    [!title, "template.problem.title"],
    [!isWholeWithin(template.question_count, MAX_QUESTIONS), "template.problem.questionCount"],
    [topics.some(({ skill }) => !skill), "template.problem.topicName"],
    [topics.some(({ weight }) => !isWholeWithin(weight, 100)), "template.problem.weight"],
    [totalWeight(topics) !== 100, "template.problem.total"],
    [!topics.some(({ required }) => required), "template.problem.required"],
    [
      lists.some(
        (lines) => lines.length > MAX_LINES || lines.some((line) => line.length > MAX_LINE_LENGTH),
      ),
      "template.problem.lines",
    ],
    [questions.some(({ text }) => !text), "template.problem.question"],
  ];
  return checks.filter(([isWrong]) => isWrong).map(([, key]) => key);
}

/** The Backend returns the same fields in another order. */
function serialize(content: TemplateContent): string {
  return JSON.stringify(cleanContent(content), (_, value: unknown) =>
    value && typeof value === "object" && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).sort(([left], [right]) => (left < right ? -1 : 1)))
      : value,
  );
}

export function isSameContent(left: TemplateContent, right: TemplateContent): boolean {
  return serialize(left) === serialize(right);
}
