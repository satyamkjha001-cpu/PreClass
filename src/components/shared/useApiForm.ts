"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import {
  useForm,
  type DefaultValues,
  type FieldValues,
  type Resolver,
} from "react-hook-form";
import type { z } from "zod";
import { errorMessage } from "@/lib/api-client";

/**
 * A form that validates with Zod and calls send(), then clears itself and
 * refreshes the page's data. Errors from send() are shown in the form.
 */
export function useApiForm<
  Input extends FieldValues,
  Output extends FieldValues,
>(
  schema: z.ZodType<Output, Input>,
  defaultValues: DefaultValues<Input>,
  send: (input: Output) => Promise<unknown>,
) {
  const router = useRouter();
  const form = useForm<Input, unknown, Output>({
    resolver: zodResolver(schema) as Resolver<Input, unknown, Output>,
    defaultValues,
  });

  const onSubmit = form.handleSubmit(async (input) => {
    try {
      await send(input);
      form.reset();
      router.refresh();
    } catch (error) {
      form.setError("root", { message: errorMessage(error) });
    }
  });

  return {
    register: form.register,
    errors: form.formState.errors,
    isPending: form.formState.isSubmitting,
    onSubmit,
  };
}

/** Optional inputs send "" when empty; the API expects them to be left out. */
export const emptyToUndefined = {
  setValueAs: (value: string) => (value === "" ? undefined : value),
};

/** Optional number inputs: "" is left out, anything else becomes a number. */
export const optionalNumber = {
  setValueAs: (value: string | number | null | undefined) =>
    value === "" || value == null ? undefined : Number(value),
};
