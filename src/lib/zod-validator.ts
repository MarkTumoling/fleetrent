import type { AnySchema } from "@tanstack/react-router";

/**
 * Local replacement for `@/lib/zod-validator`, which pins zod v3 peers while
 * this project standardizes on zod v4. TanStack Router consumes Standard Schema
 * validators natively; the adapter only re-exports that support.
 */
export function zodValidator<TSchema extends AnySchema>(schema: TSchema): TSchema {
  return schema;
}
