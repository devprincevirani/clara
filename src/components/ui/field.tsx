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
  /** Stands in the line of the label, for example a tick or a link. */
  beside?: ReactNode;
  className?: string;
  /** Gets the props that connect the input with its label, hint and error. */
  children: (props: ControlProps) => ReactNode;
};

const inputStyles =
  "block min-h-14 w-full rounded-control border-2 border-control bg-paper px-4 py-2.5 text-[1.1875rem] focus-visible:border-action focus-visible:outline-offset-0 aria-invalid:border-notice-line";

/** What went wrong, in words. The same look below a field and above a button. */
export function ErrorText({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p
      id={id}
      role="alert"
      className="mt-2 rounded-lg bg-notice px-3.5 py-2 font-semibold leading-snug text-notice-ink ring-1 ring-inset ring-notice-line"
    >
      {children}
    </p>
  );
}

/** One question in a form: label, input, hint and error. */
export function Field({
  name,
  label,
  hint,
  error,
  beside,
  className,
  children,
}: FieldProps) {
  const hintId = `${name}-hint`;
  const errorId = `${name}-error`;
  const describedBy = [error ? errorId : null, hint ? hintId : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={className}>
      <div className="mb-1.5 flex flex-wrap items-center gap-x-2.5">
        <label htmlFor={name} className="text-lg font-bold">
          {label}
        </label>
        {beside}
      </div>
      {children({
        id: name,
        name,
        className: inputStyles,
        "aria-invalid": Boolean(error),
        "aria-describedby": describedBy || undefined,
      })}
      {error ? <ErrorText id={errorId}>{error}</ErrorText> : null}
      {hint ? (
        <div id={hintId} className="mt-2 text-base leading-snug text-ink-soft">
          {hint}
        </div>
      ) : null}
    </div>
  );
}
