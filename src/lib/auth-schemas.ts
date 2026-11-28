import { z } from "zod";
import { emailSchema } from "./schemas";

export const signInSchema = z.object({ email: emailSchema.transform(v => v.toLowerCase()), password: z.string().min(1, "Password is required").max(256) });
export const passwordSchema = z.string().min(8, "Use at least 8 characters").max(256);
export const signUpSchema = signInSchema.extend({ password: passwordSchema, fullName: z.string().trim().min(2, "Enter your full name").max(120) });
export function safeDestination(value: unknown): string | null {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u0020]/.test(value)) return null;
  if (value.startsWith("/auth") || value.startsWith("/login") || value.startsWith("/reset-password")) return null;
  return value;
}