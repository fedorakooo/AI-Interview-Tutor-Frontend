import { z } from "zod";
import type { TranslationKey } from "@/lib/i18n/dictionaries";

/** A message of a schema is a key of the dictionary. `FormField` translates it. */
const message = (key: TranslationKey) => key;

const nameSchema = z
  .string()
  .trim()
  .regex(/^[a-zA-Zа-яА-ЯёЁ\-'\s]{3,30}$/, message("validation.name"));

const usernameSchema = z
  .string()
  .trim()
  .regex(/^[a-zA-Z0-9_.]{4,30}$/, message("validation.username"))
  .refine((v) => !/^[._]|[._]$|[._]{2,}/.test(v), message("validation.username"));

const phoneSchema = z
  .string()
  .transform((v) => v.replace(/[^\d+]/g, ""))
  .refine((v) => /^\+?\d{10,15}$/.test(v), message("validation.phone"));

const passwordSchema = z
  .string()
  .min(8, message("validation.password"))
  .max(128, message("validation.password"))
  .regex(/\d/, message("validation.password"));

const emailSchema = z.email(message("validation.email"));

export const profileSchema = z.object({
  first_name: nameSchema,
  second_name: nameSchema,
  phone_number: phoneSchema,
  email: emailSchema,
});

export const signupSchema = profileSchema.extend({
  username: usernameSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  username: z.string().min(1, message("validation.required")),
  password: z.string().min(1, message("validation.required")),
});

export const resetPasswordRequestSchema = z.object({ email: emailSchema });

export const resetPasswordConfirmSchema = z
  .object({
    new_password: passwordSchema,
    confirm_password: z.string(),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: message("validation.passwordMismatch"),
    path: ["confirm_password"],
  });

export type ProfileFormValues = z.infer<typeof profileSchema>;
export type SignupFormValues = z.infer<typeof signupSchema>;
export type LoginFormValues = z.infer<typeof loginSchema>;
export type ResetPasswordRequestValues = z.infer<typeof resetPasswordRequestSchema>;
export type ResetPasswordConfirmValues = z.infer<typeof resetPasswordConfirmSchema>;
