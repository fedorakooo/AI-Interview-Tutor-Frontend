"use client";

import { PlanCards } from "@/components/marketing/plan-cards";
import { useI18n } from "@/lib/i18n/provider";

export default function PricingPage() {
  const { t } = useI18n();
  return (
    <div className="bg-[#f7f3ec] py-20 text-slate-900">
      <div className="mx-auto max-w-6xl space-y-10 px-4">
        <div className="max-w-2xl space-y-3">
          <h1 className="text-4xl font-semibold tracking-tight">{t("pricing.title")}</h1>
          <p className="text-slate-600">{t("pricing.description")}</p>
        </div>
        <PlanCards />
      </div>
    </div>
  );
}
