import type { ReactNode } from "react";

type ControlProps = {
  id: string;
  name: string;
  className: string;
  "aria-invalid": boolean;
  "aria-describedby": string | undefined;
};

type FieldProps = {
  name: string;
  label: string;
  hint?: ReactNode;
  error?: string | null;
  className?: string;
  /** Gets the props that connect the input with its label, hint and error. */
  children: (props: ControlProps) => ReactNode;
};

const inputStyles =
  "mt-2 block min-h-touch w-full rounded-control border border-control bg-paper px-4 py-2.5 aria-invalid:border-2 aria-invalid:border-notice-line";

/** One question in a form: label, input, hint and error. */
export function Field({ name, label, hint, error, className, children }: FieldProps) {
  const hintId = `${name}-hint`;
  const errorId = `${name}-error`;
  const describedBy = [error ? errorId : null, hint ? hintId : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={className}>
      <label htmlFor={name} className="text-lg font-semibold">
        {label}
      </label>
      {children({
        id: name,
        name,
        className: inputStyles,
        "aria-invalid": Boolean(error),
        "aria-describedby": describedBy || undefined,
      })}
      {error ? (
        <p id={errorId} role="alert" className="mt-2 font-semibold text-notice-ink">
          {error}
        </p>
      ) : null}
      {hint ? (
        <p id={hintId} className="mt-2 text-base text-ink-soft">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
