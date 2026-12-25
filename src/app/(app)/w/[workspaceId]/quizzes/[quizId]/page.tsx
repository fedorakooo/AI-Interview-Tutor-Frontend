import { QuizScreen } from "@/components/quizzes/quiz-screen";

type Props = { params: Promise<{ quizId: string }> };

export default async function QuizPage({ params }: Props) {
  const { quizId } = await params;
  return <QuizScreen key={quizId} quizId={quizId} />;
}
