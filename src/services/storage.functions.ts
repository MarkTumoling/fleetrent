import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
export const getPrivateFile = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(z.object({ bucket: z.enum(["customer-licenses", "vehicle-documents", "damage-photos"]), path: z.string().min(1).max(1024).refine(path => !path.startsWith("/") && !path.includes("..") && !path.includes("\\"), "Invalid file path") })).handler(async ({ data, context }) => {
  const result = await context.supabase.storage.from(data.bucket).createSignedUrl(data.path, 60);
  if (result.error) throw new Error("This private file could not be opened.");
  return { url: result.data.signedUrl, expiresIn: 60 };
});