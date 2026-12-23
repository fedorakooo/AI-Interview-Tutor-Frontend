import { z } from "zod";
import type { TranslationKey } from "@/lib/i18n/dictionaries";

const message = (key: TranslationKey) => key;

export const organizationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, message("validation.organizationName"))
    .max(120, message("validation.organizationName")),
});

export const invitationSchema = z.object({
  email: z
    .string()
    .trim()
    .pipe(z.email(message("validation.email"))),
  role: z.enum(["member", "admin"]),
});

export type OrganizationFormValues = z.infer<typeof organizationSchema>;
export type InvitationFormValues = z.infer<typeof invitationSchema>;
