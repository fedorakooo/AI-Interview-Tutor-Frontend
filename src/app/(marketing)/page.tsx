"use client";

import Link from "next/link";
import { ChartLine, FileText, Target } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { PlanCards } from "@/components/marketing/plan-cards";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

const STEPS = [
  ["landing.step1Title", "landing.step1Body"],
  ["landing.step2Title", "landing.step2Body"],
  ["landing.step3Title", "landing.step3Body"],
] as const;

const FEATURES = [
  { icon: Target, title: "landing.feature1Title", body: "landing.feature1Body" },
  { icon: ChartLine, title: "landing.feature2Title", body: "landing.feature2Body" },
  { icon: FileText, title: "landing.feature3Title", body: "landing.feature3Body" },
] as const;

const FAQ = [
  ["landing.faq1Question", "landing.faq1Answer"],
  ["landing.faq2Question", "landing.faq2Answer"],
  ["landing.faq3Question", "landing.faq3Answer"],
] as const;

export default function LandingPage() {
  const { t } = useI18n();

  return (
    <div className="overflow-hidden">
      <section className="relative mx-auto flex max-w-6xl flex-col items-start gap-8 px-4 pb-24 pt-16 text-teal-50 md:pt-24">
        <div className="marketing-orb pointer-events-none absolute -right-16 top-8 h-64 w-64 rounded-full bg-amber-300/20 blur-3xl" />
        <div className="marketing-orb-delayed pointer-events-none absolute left-10 top-40 h-40 w-40 rounded-full bg-teal-300/20 blur-3xl" />
        <p className="rounded-full border border-teal-200/30 bg-teal-950/40 px-3 py-1 text-xs uppercase tracking-[0.2em] text-teal-100">
          AI Interview Tutor
        </p>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight sm:text-6xl">
          {t("landing.title")}
        </h1>
        <p className="max-w-2xl text-lg text-teal-100/80">{t("landing.subtitle")}</p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/signup"
            className={cn(buttonVariants({ size: "lg" }), "bg-amber-400 text-slate-950 hover:bg-amber-300")}
          >
            {t("landing.ctaPrimary")}
          </Link>
          <Link
            href="/pricing"
            className={cn(
              buttonVariants({ size: "lg", variant: "outline" }),
              "border-teal-200/40 bg-transparent text-teal-50 hover:bg-teal-900/40",
            )}
          >
            {t("landing.ctaSecondary")}
          </Link>
        </div>
      </section>

      <section className="bg-[#f7f3ec] py-20 text-slate-900">
        <div className="mx-auto max-w-6xl space-y-10 px-4">
          <h2 className="text-3xl font-semibold tracking-tight">{t("landing.howTitle")}</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {STEPS.map(([title, body], index) => (
              <Card
                key={title}
                className="marketing-card border-teal-900/10 bg-white/80 shadow-sm"
                style={{ animationDelay: `${index * 80}ms` }}
              >
                <CardHeader>
                  <CardTitle className="text-lg">
                    <span className="mr-2 inline-flex size-7 items-center justify-center rounded-full bg-teal-900 text-sm text-amber-200">
                      {index + 1}
                    </span>
                    {t(title)}
                  </CardTitle>
                  <CardDescription className="text-slate-600">{t(body)}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#f4efe6] py-20 text-slate-900">
        <div className="mx-auto max-w-6xl space-y-10 px-4">
          <h2 className="text-3xl font-semibold tracking-tight">{t("landing.featuresTitle")}</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card key={feature.title} className="border-teal-900/10 bg-white">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Icon className="size-5 text-teal-800" />
                      {t(feature.title)}
                    </CardTitle>
                    <CardDescription className="text-slate-600">{t(feature.body)}</CardDescription>
                  </CardHeader>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-[#f7f3ec] py-20 text-slate-900">
        <div className="mx-auto max-w-6xl space-y-10 px-4">
          <h2 className="text-3xl font-semibold tracking-tight">{t("landing.plansTitle")}</h2>
          <PlanCards />
        </div>
      </section>

      <section className="bg-[#f4efe6] py-20 text-slate-900">
        <div className="mx-auto max-w-6xl space-y-8 px-4">
          <h2 className="text-3xl font-semibold tracking-tight">{t("landing.faqTitle")}</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {FAQ.map(([question, answer]) => (
              <Card key={question} className="border-teal-900/10 bg-white">
                <CardHeader>
                  <CardTitle className="text-base">{t(question)}</CardTitle>
                  <CardDescription className="text-slate-600">{t(answer)}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
