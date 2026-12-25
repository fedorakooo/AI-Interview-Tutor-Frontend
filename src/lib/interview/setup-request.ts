import {
  INTERVIEW_LANGUAGES,
  LEVELS,
  type InterviewLanguage,
  type InterviewLevel,
} from "@/lib/api/interviews";

export type SetupSource = "catalogue" | "job" | "adaptive";

/** What the address of the page of a new interview asks for. */
export type SetupRequest = {
  source?: SetupSource;
  templateId?: string;
  options?: { level: InterviewLevel; language: InterviewLanguage };
};

export function readSetupRequest(query: Record<string, unknown>): SetupRequest {
  const level = LEVELS.find((item) => item === query.level);
  const language = INTERVIEW_LANGUAGES.find((item) => item === query.language);
  return {
    source: query.source === "adaptive" ? "adaptive" : undefined,
    templateId: typeof query.template === "string" ? query.template : undefined,
    options: level && language ? { level, language } : undefined,
  };
}
