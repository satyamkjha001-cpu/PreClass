import type { ComponentProps, ReactNode } from "react";

/** Form building blocks, so every form looks and behaves the same. */

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 aria-invalid:border-red-500";

type FieldProps = { id: string; label: string; error?: string };

/** Connects an input to its error text for screen readers. */
function errorProps(id: string, error?: string) {
  return error
    ? { "aria-invalid": true, "aria-describedby": `${id}-error` }
    : {};
}

function Field({ id, label, error, children }: FieldProps & { children: ReactNode }) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-medium text-slate-700"
      >
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

export function TextField({
  label,
  error,
  ...input
}: FieldProps & ComponentProps<"input">) {
  return (
    <Field id={input.id} label={label} error={error}>
      <input
        className={inputClass}
        {...errorProps(input.id, error)}
        {...input}
      />
    </Field>
  );
}

export function TextAreaField({
  label,
  error,
  ...input
}: FieldProps & ComponentProps<"textarea">) {
  return (
    <Field id={input.id} label={label} error={error}>
      <textarea
        rows={8}
        className={inputClass}
        {...errorProps(input.id, error)}
        {...input}
      />
    </Field>
  );
}

export function SelectField({
  label,
  error,
  ...input
}: FieldProps & ComponentProps<"select">) {
  return (
    <Field id={input.id} label={label} error={error}>
      <select
        className={inputClass}
        {...errorProps(input.id, error)}
        {...input}
      />
    </Field>
  );
}

/** An error that belongs to the whole form, such as a wrong password. */
export function FormError({ children }: { children?: ReactNode }) {
  return children ? (
    <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
      {children}
    </p>
  ) : null;
}

type SubmitButtonProps = { isPending: boolean; children: ReactNode };

export function SubmitButton({ isPending, children }: SubmitButtonProps) {
  return (
    <button
      type="submit"
      disabled={isPending}
      className="w-full rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {isPending ? "Please wait…" : children}
    </button>
  );
}
