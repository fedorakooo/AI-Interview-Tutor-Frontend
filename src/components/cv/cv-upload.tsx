"use client";

import { Upload } from "lucide-react";
import { useId, useRef, useState } from "react";
import { ErrorState, LoadingState } from "@/components/common/states";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { MAX_CV_BYTES } from "@/lib/api/workspaces";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { useI18n } from "@/lib/i18n/provider";
import { errorMessage } from "@/lib/utils/error-message";
import { cn } from "@/lib/utils";
import {
  useAcceptConsent,
  useCvConsent,
  useUploadCv,
} from "@/lib/workspace/queries";

/** The gateway refuses a big file without the headers that a browser needs to show the answer. */
function checkFile(file: File): TranslationKey | null {
  if (!file.name.toLowerCase().endsWith(".pdf"))
    return "error.UNSUPPORTED_MEDIA_TYPE";
  if (file.size === 0) return "error.FILE_EMPTY";
  return file.size > MAX_CV_BYTES ? "error.FILE_TOO_LARGE" : null;
}

/** The warning and the consent come before the first file. Without the consent nothing is uploaded. */
export function CvUpload() {
  const { t } = useI18n();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState<TranslationKey | null>(null);
  const consent = useCvConsent();
  const accept = useAcceptConsent();
  const upload = useUploadCv();

  if (consent.isPending) return <LoadingState rows={1} />;
  if (!consent.data) {
    return (
      <ErrorState
        error={consent.error}
        onRetry={() => void consent.refetch()}
      />
    );
  }

  if (!consent.data.accepted_at) {
    const document = consent.data;
    return (
      <section
        aria-labelledby={`${id}-consent`}
        className="space-y-3 rounded-lg border border-amber-500/40 bg-amber-500/5 p-4 text-sm"
      >
        <h3 id={`${id}-consent`} className="font-medium">
          {t("consent.title")}
        </h3>
        <p>{t("consent.body")}</p>
        <p className="text-muted-foreground">{t("consent.optional")}</p>
        {accept.isError && (
          <p role="alert" className="text-destructive">
            {errorMessage(accept.error, t)}
          </p>
        )}
        <Button
          size="sm"
          disabled={accept.isPending}
          onClick={() => accept.mutate(document)}
        >
          {t("consent.accept")}
        </Button>
      </section>
    );
  }

  const handleFile = (file: File | undefined) => {
    if (input.current) input.current.value = "";
    if (!file) return;
    const found = checkFile(file);
    setProblem(found);
    upload.reset();
    if (!found) upload.mutate(file);
  };

  return (
    <div
      className="relative space-y-2"
      // Without this the browser leaves the page and opens the dropped file.
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        if (!upload.isPending) handleFile(event.dataTransfer.files[0]);
      }}
    >
      {/* A visible file input has texts in the language of the browser, not of the page. */}
      <input
        ref={input}
        id={id}
        type="file"
        accept="application/pdf,.pdf"
        disabled={upload.isPending}
        aria-describedby={`${id}-hint`}
        onChange={(event) => handleFile(event.target.files?.[0])}
        className="peer sr-only"
      />
      <Label
        htmlFor={id}
        className={cn(
          buttonVariants({ variant: "outline" }),
          "cursor-pointer peer-focus-visible:border-ring peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50 peer-disabled:pointer-events-none",
        )}
      >
        <Upload aria-hidden />
        {t("cv.upload")}
      </Label>
      <p id={`${id}-hint`} className="text-sm text-muted-foreground">
        {t(upload.isPending ? "cv.uploading" : "cv.uploadHint")}
      </p>
      {(problem || upload.isError) && (
        <p role="alert" className="text-sm text-destructive">
          {problem ? t(problem) : errorMessage(upload.error, t)}
        </p>
      )}
    </div>
  );
}
