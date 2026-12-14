import { supabase } from "@/integrations/supabase/client";
import { emailSchema } from "@/lib/schemas";
import { passwordSchema, signUpSchema } from "@/lib/auth-schemas";

export async function acceptSession(session: { access_token: string; refresh_token: string }) {
  const { error } = await supabase.auth.setSession(session);
  if (error) throw new Error("Your sign-in session could not be saved.");
}
export async function registerAccount(input: unknown) {
  const data = signUpSchema.parse(input);
  const result = await supabase.auth.signUp({
    email: data.email,
    password: data.password,
    options: {
      data: { full_name: data.fullName },
      emailRedirectTo: `${window.location.origin}/auth/callback`,
    },
  });
  if (result.error)
    throw new Error("Account registration failed. Please check your details and try again.");
  return Boolean(result.data.session);
}
export async function requestPasswordReset(input: string) {
  const email = emailSchema.parse(input);
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/reset-password`,
  });
  if (error) throw new Error("The password-reset request could not be sent.");
}
export async function updateRecoveredPassword(input: string) {
  const password = passwordSchema.parse(input);
  const { data, error: sessionError } = await supabase.auth.getUser();
  if (sessionError || !data.user) throw new Error("Your recovery link is invalid or expired.");
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw new Error("Your new password could not be saved.");
}
export async function signOutAccount() {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error("Sign-out failed. Please try again.");
}
export async function changeAccountPassword(password: string, currentPassword: string) {
  const next = passwordSchema.parse(password);
  if (!currentPassword) throw new Error("Enter your current password.");
  const { error } = await supabase.auth.updateUser({
    password: next,
    current_password: currentPassword,
  });
  if (error)
    throw new Error(
      "Password was not changed. Check your current password and sign in again if needed.",
    );
}
