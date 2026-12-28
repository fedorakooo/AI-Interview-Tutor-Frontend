"use client";

import {
  CartesianGrid,
  LabelList,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toChartPoints, VERDICT_SCALE, type ChartPoint } from "@/components/progress/chart-points";
import type { TopicProgress } from "@/lib/api/interviews";
import { formatDate } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";

/** One line for one topic. The table under the chart has the same values as text. */
export function TopicChart({ topic }: { topic: TopicProgress }) {
  const { t, locale } = useI18n();
  const points = toChartPoints(topic).map((point) => ({
    ...point,
    // A gap has no dot, so it has no label either.
    levelName: point.value === null ? null : t(`level.${point.level}`),
  }));

  return (
    <div
      role="img"
      aria-label={t("progress.chartLabel", { title: topic.title })}
      className="h-48 w-full text-muted-foreground"
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 24, right: 24, bottom: 4, left: 8 }}>
          <CartesianGrid vertical={false} syncWithTicks stroke="var(--border)" />
          <XAxis
            dataKey="index"
            tickFormatter={(index: number) => {
              const point = points[index];
              return point ? formatDate(point.finishedAt, locale) : "";
            }}
            tick={{ fill: "currentColor", fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: "var(--border)" }}
            minTickGap={16}
          />
          <YAxis
            domain={[0.75, 3.25]}
            ticks={VERDICT_SCALE.map((_, index) => index + 1)}
            tickFormatter={(value: number) => {
              const verdict = VERDICT_SCALE[value - 1];
              return verdict ? t(`verdict.${verdict}`) : "";
            }}
            tick={{ fill: "currentColor", fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            width={88}
          />
          <Tooltip
            cursor={{ stroke: "var(--border)" }}
            content={({ active, payload }) => {
              const point = payload?.[0]?.payload as ChartPoint | undefined;
              if (!active || !point) return null;
              return (
                <div className="rounded-lg border bg-popover p-2 text-xs text-popover-foreground shadow-md">
                  <p className="font-medium">{t(`verdict.${point.verdict}`)}</p>
                  <p>
                    {formatDate(point.finishedAt, locale)} · {t(`level.${point.level}`)}
                  </p>
                  {point.isAssisted && <p>{t("report.withHint")}</p>}
                  {point.isReportPartial && <p>{t("progress.partial")}</p>}
                </div>
              );
            }}
          />
          <Line
            dataKey="value"
            type="linear"
            stroke="var(--foreground)"
            strokeWidth={2}
            dot={({ key, cx, cy, payload }) => {
              const { value, isReportPartial } = payload as ChartPoint;
              if (value === null) return <g key={key} />;
              return (
                <circle
                  key={key}
                  cx={cx}
                  cy={cy}
                  r={4}
                  fill={isReportPartial ? "var(--card)" : "var(--foreground)"}
                  stroke={isReportPartial ? "var(--foreground)" : "var(--card)"}
                  strokeWidth={2}
                />
              );
            }}
            activeDot={{ r: 6 }}
            isAnimationActive={false}
          >
            <LabelList
              dataKey="levelName"
              position="top"
              offset={10}
              fill="currentColor"
              fontSize={11}
            />
          </Line>
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
