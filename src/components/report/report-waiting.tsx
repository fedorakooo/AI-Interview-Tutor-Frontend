"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import type { Interview } from "@/lib/api/interviews";
import { useI18n } from "@/lib/i18n/provider";
import { isInterviewOpen } from "@/lib/interview/status";
import { useWorkspace } from "@/lib/workspace/provider";

export function ReportWaiting({ interview }: { interview: Interview }) {
  const { t } = useI18n();
  const { paths } = useWorkspace();
  return (
    <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed p-8 text-center">
      <Loader2 aria-hidden className="size-8 animate-spin text-muted-foreground motion-reduce:animate-none" />
      <h1 className="text-xl font-semibold">{t("report.waitingTitle")}</h1>
      <p role="status" className="max-w-md text-sm text-muted-foreground">
        {t("report.waitingBody")}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        {isInterviewOpen(interview) && (
          <Link
            href={paths.interview(interview.id)}
            className={buttonVariants({ variant: "outline" })}
          >
            {t("report.backToInterview")}
          </Link>
        )}
        <Link href={paths.interviews} className={buttonVariants({ variant: "outline" })}>
          {t("limit.openHistory")}
        </Link>
      </div>
    </div>
  );
}
