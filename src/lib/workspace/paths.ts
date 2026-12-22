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
    cvs: `${root}/cvs`,
    plan: `${root}/plan`,
  };
}
