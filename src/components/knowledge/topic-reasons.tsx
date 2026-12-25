"use client";

import type { TopicReason } from "@/lib/api/knowledge";
import { formatDate } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";
import { useTopicReasons } from "@/lib/knowledge/queries";

export function TopicReasonList({ reasons }: { reasons: TopicReason[] }) {
  const { t, locale } = useI18n();
  return (
    <ul className="space-y-3">
      {reasons.map(({ skill_key: key, name, reason, score, checked_at: checkedAt }) => (
        <li key={key} className="border-l-2 pl-3">
          <p className="font-medium">{name}</p>
          <p className="text-sm text-muted-foreground">
            {checkedAt && score !== null
              ? t(`adaptive.reason.${reason}`, { score, date: formatDate(checkedAt, locale) })
              : t(reason === "not_assessed" ? "adaptive.reason.not_assessed" : `knowledge.gap.${reason}`)}
          </p>
        </li>
      ))}
    </ul>
  );
}

/** The reasons of an adaptive interview. It shows nothing for every other one. */
export function SessionTopicReasons({ sessionId }: { sessionId: string }) {
  const { t } = useI18n();
  const { data } = useTopicReasons(sessionId);
  if (!data?.reasons.length) return null;
  return (
    <section aria-labelledby="topic-reasons" className="space-y-3">
      <h2 id="topic-reasons" className="text-xl font-semibold">
        {t("adaptive.reasonsTitle")}
      </h2>
      <TopicReasonList reasons={data.reasons} />
    </section>
  );
}
