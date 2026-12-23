"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { CoreSchemas } from "@/lib/api/core";
import { interviewsApi } from "@/lib/api/interviews";
import { createKeyKeeper } from "@/lib/interview/idempotency";
import { useWorkspace } from "@/lib/workspace/provider";
import { invalidateInterviews } from "@/lib/workspace/queries";

type StartRequest =
  | { kind: "catalogue"; body: CoreSchemas["SessionRequest"] }
  | { kind: "draft"; draftId: string; body: CoreSchemas["SessionFromDraftRequest"] };

export function useStartInterview() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { workspace, paths } = useWorkspace();
  const [keyFor] = useState(createKeyKeeper);

  return useMutation({
    mutationFn: (request: StartRequest) => {
      const key = keyFor(request);
      return request.kind === "catalogue"
        ? interviewsApi.create(workspace.id, key, request.body)
        : interviewsApi.createFromDraft(workspace.id, request.draftId, key, request.body);
    },
    onSuccess: ({ id }) => router.push(paths.interview(id)),
    // A refusal can mean that the limit on the screen is out of date.
    onError: () => void invalidateInterviews(queryClient, workspace.id),
  });
}
