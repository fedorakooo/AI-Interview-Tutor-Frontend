"use client";

import { ExternalLink } from "lucide-react";
import { ErrorState, LoadingState } from "@/components/common/states";
import { SourceFormatSelect } from "@/components/report/source-format-select";
import { useI18n } from "@/lib/i18n/provider";
import { useSources } from "@/lib/workspace/queries";

/** An address comes from a table that people fill in, and a link must not run a script. */
function isWebAddress(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

export function ReportSources({ sessionId }: { sessionId: string }) {
  const { t } = useI18n();
  const { data, isPending, error, refetch } = useSources(sessionId);

  return (
    <section aria-labelledby="report-sources" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="report-sources" className="text-xl font-semibold">
          {t("sources.title")}
        </h2>
        <SourceFormatSelect />
      </div>
      {isPending ? (
        <LoadingState rows={2} />
      ) : !data ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : data.topics.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("sources.noWeakTopics")}</p>
      ) : (
        data.topics.map((topic) => (
          <div key={topic.topic_id} className="space-y-2 rounded-xl border p-4 text-sm">
            <h3 className="font-medium">{topic.title}</h3>
            {topic.is_approximate && topic.matched_title && (
              <p className="text-muted-foreground">
                {t("sources.approximate", { title: topic.matched_title })}
              </p>
            )}
            {topic.sources.length === 0 ? (
              <p className="text-muted-foreground">{t("sources.none")}</p>
            ) : (
              <ul className="space-y-2">
                {topic.sources.map((source) => (
                  <li key={source.id}>
                    {isWebAddress(source.url) ? (
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 underline underline-offset-4"
                      >
                        {source.title}
                        <ExternalLink aria-hidden className="size-3.5" />
                        <span className="sr-only">{t("sources.newTab")}</span>
                      </a>
                    ) : (
                      source.title
                    )}
                    <span className="text-muted-foreground">
                      {" "}
                      · {t(`sources.format.${source.format}`)} · {t(`language.${source.language}`)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))
      )}
    </section>
  );
}
