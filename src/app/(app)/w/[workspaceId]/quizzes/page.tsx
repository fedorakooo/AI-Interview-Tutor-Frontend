import { QuizzesScreen } from "@/components/quizzes/quizzes-screen";

type Props = { searchParams: Promise<{ session?: string | string[]; topic?: string | string[] }> };

export default async function QuizzesPage({ searchParams }: Props) {
  const { session, topic } = await searchParams;
  const hasTopic = typeof session === "string" && typeof topic === "string";
  return (
    <QuizzesScreen
      initialTopic={hasTopic ? { session_id: session, topic_id: topic } : undefined}
    />
  );
}
