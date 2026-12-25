import { z } from "zod";

// UUID validation for route parameters and relationships.
export const uuidSchema = z.uuid();

// Pagination query parameters.
// URL query values arrive as strings, so coerce them into numbers.
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

// Reusable search query.
export const searchSchema = z.object({
  search: z.string().trim().min(1).max(100).optional(),
});

// Reusable ID parameter.
export const idParamSchema = z.object({
  id: uuidSchema,
});

// Pagination + search combined.
export const paginationSearchSchema = paginationSchema.extend({
  search: z.string().trim().min(1).max(100).optional(),
});

// Email, trimmed and lowercased before it is checked.
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Please provide a valid email address").max(254));

// Building blocks shared by the module schemas.
export const titleSchema = z
  .string()
  .trim()
  .min(2, "Enter at least 2 characters")
  .max(150, "Use at most 150 characters");
export const descriptionSchema = z.string().trim().max(2000);
export const orderSchema = z.number().int().min(0).max(10_000);
export const minutesSchema = z.number().int().min(1).max(1440);

// Accepts "2026-01-31" or a full ISO date-time and returns a Date.
export const dateSchema = z
  .union([z.iso.date(), z.iso.datetime({ offset: true })], {
    error: "Use a date such as 2026-01-31",
  })
  .transform((value) => new Date(value));

// PATCH bodies must change something.
export function hasChanges(body: object): boolean {
  return Object.keys(body).length > 0;
}

export const NO_CHANGES_MESSAGE = "Provide at least one field to update";

// Infer TypeScript types directly from Zod.
export type PaginationInput = z.infer<typeof paginationSchema>;
export type SearchInput = z.infer<typeof searchSchema>;
export type IdParamInput = z.infer<typeof idParamSchema>;
export type PaginationSearchInput = z.infer<
  typeof paginationSearchSchema
>;
