import type { InterviewLevel, TopicProgress, Verdict } from "@/lib/api/interviews";

export const VERDICT_SCALE = ["weak", "adequate", "strong"] as const satisfies Verdict[];

export type ChartPoint = {
  /** The place in time order. Dates repeat when a person trains twice a day. */
  index: number;
  finishedAt: string;
  level: InterviewLevel;
  verdict: Verdict;
  /** Empty without a verdict, which leaves a gap and not a zero. */
  value: number | null;
  isAssisted: boolean;
  isReportPartial: boolean;
};

export function toChartPoints({ results }: TopicProgress): ChartPoint[] {
  return results.map((result, index) => {
    const place = VERDICT_SCALE.findIndex((verdict) => verdict === result.verdict);
    return {
      index,
      finishedAt: result.finished_at,
      level: result.level,
      verdict: result.verdict,
      value: place === -1 ? null : place + 1,
      isAssisted: result.is_assisted,
      isReportPartial: result.is_report_partial,
    };
  });
}
