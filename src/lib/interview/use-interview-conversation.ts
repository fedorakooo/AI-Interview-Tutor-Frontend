"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { AppError } from "@/lib/api/client";
import { interviewsApi } from "@/lib/api/interviews";
import { env } from "@/lib/env";
import { ConnectionRefusedError, InterviewConnection } from "./connection";
import type { StopReason } from "./conversation";

const REFUSALS: Record<string, StopReason> = {
  INTERVIEW_SESSION_EXPIRED: "expired",
  INTERVIEW_SESSION_FINISHED: "finished",
};

export async function fetchConnectionToken(workspaceId: string, sessionId: string): Promise<string> {
  try {
    return (await interviewsApi.createConnectionToken(workspaceId, sessionId)).token;
  } catch (error) {
    if (error instanceof AppError) {
      const reason = REFUSALS[error.errorCode ?? ""];
      if (reason) throw new ConnectionRefusedError(reason);
      if (error.status === 403 || error.status === 404) throw new ConnectionRefusedError("forbidden");
    }
    throw error;
  }
}

/** The component that calls it needs the session as its key: one connection serves one interview. */
export function useInterviewConversation(workspaceId: string, sessionId: string) {
  const [connection] = useState(
    () =>
      new InterviewConnection({
        // The token goes into the first message. An address would leave it in the logs of every proxy.
        url: `${env.NEXT_PUBLIC_WS_BASE_URL.replace(/\/$/, "")}/api/v1/interview/ws`,
        fetchToken: () => fetchConnectionToken(workspaceId, sessionId),
      }),
  );
  const state = useSyncExternalStore(
    connection.subscribe,
    connection.getState,
    connection.getState,
  );

  useEffect(() => {
    connection.start();
    return () => connection.dispose();
  }, [connection]);

  return { state, connection };
}
