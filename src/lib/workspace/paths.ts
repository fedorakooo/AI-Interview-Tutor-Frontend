export function workspacePaths(workspaceId: string) {
  const root = `/w/${encodeURIComponent(workspaceId)}`;
  const interview = (sessionId: string) => `${root}/interviews/${encodeURIComponent(sessionId)}`;
  return {
    home: root,
    newInterview: `${root}/interviews/new`,
    interviews: `${root}/interviews`,
    interview,
    report: (sessionId: string) => `${interview(sessionId)}/report`,
    transcript: (sessionId: string) => `${interview(sessionId)}/transcript`,
    progress: `${root}/progress`,
    knowledge: `${root}/knowledge`,
    adaptiveInterview: `${root}/interviews/new?source=adaptive`,
    /** Opens the catalogue with this template, if it is still there. */
    recheck: (query: { template: string; level: string; language: string }) =>
      `${root}/interviews/new?${new URLSearchParams(query)}`,
    quizzes: `${root}/quizzes`,
    /** Opens the form of a new quiz with a topic of an interview. */
    newQuiz: (session: string, topic: string) =>
      `${root}/quizzes?${new URLSearchParams({ session, topic })}`,
    quiz: (quizId: string) => `${root}/quizzes/${encodeURIComponent(quizId)}`,
    quizReviews: `${root}/quizzes/review`,
    cvs: `${root}/cvs`,
    plan: `${root}/plan`,
    /** The plan after the person comes back from the payment page. */
    planAfter: (payment: string | null) => `${root}/plan${payment ? `?payment=${payment}` : ""}`,
    members: `${root}/members`,
    templates: `${root}/templates`,
    newTemplate: `${root}/templates/new`,
    template: (templateId: string) => `${root}/templates/${encodeURIComponent(templateId)}`,
    settings: `${root}/settings`,
  };
}
