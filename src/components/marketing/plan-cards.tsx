"use client";

import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { loginPath } from "@/lib/auth/redirect";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

type Plan = {
  name: TranslationKey;
  body: TranslationKey;
  points: TranslationKey[];
  action?: { href: string; label: TranslationKey };
  isHighlighted?: boolean;
};

const PLANS: Plan[] = [
  {
    name: "plan.trial",
    body: "pricing.trialBody",
    points: ["pricing.trial1", "pricing.trial2", "pricing.trial3"],
    action: { href: "/signup", label: "pricing.trialCta" },
  },
  {
    name: "plan.pro",
    body: "pricing.proBody",
    points: ["pricing.pro1", "pricing.pro2", "pricing.pro3"],
    action: { href: loginPath("/workspace-plan"), label: "pricing.proCta" },
    isHighlighted: true,
  },
  {
    name: "plan.team",
    body: "pricing.teamBody",
    points: ["pricing.team1", "pricing.team2", "pricing.team3"],
  },
];

export function PlanCards() {
  const { t } = useI18n();
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {PLANS.map(({ name, body, points, action, isHighlighted }) => (
        <Card
          key={name}
          className={cn(
            "border-teal-900/10 bg-white text-slate-900",
            isHighlighted && "border-amber-400/70 shadow-md shadow-amber-200/50",
          )}
        >
          <CardHeader>
            <CardTitle>
              <h3>{t(name)}</h3>
            </CardTitle>
            <CardDescription className="text-slate-600">{t(body)}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ul className="space-y-2 text-sm text-slate-600">
              {points.map((point) => (
                <li key={point} className="flex gap-2">
                  <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-teal-700" />
                  {t(point)}
                </li>
              ))}
            </ul>
            {action && (
              <Link
                href={action.href}
                className={cn(
                  buttonVariants(),
                  "w-full bg-amber-400 text-slate-950 hover:bg-amber-300",
                )}
              >
                {t(action.label)}
              </Link>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
