"use client";

import { cn } from "@/lib/cn";

type RadioCardsProps<Value extends string> = {
  name: string;
  legend: string;
  options: { value: Value; label: string; hint?: string }[];
  value: Value;
  onChange: (value: Value) => void;
  className?: string;
};

/** One choice from a few, shown as large boxes that are easy to tap. */
export function RadioCards<Value extends string>({
  name,
  legend,
  options,
  value,
  onChange,
  className,
}: RadioCardsProps<Value>) {
  return (
    <fieldset className={className}>
      <legend className="text-lg font-semibold">{legend}</legend>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              "flex min-h-14 cursor-pointer gap-3 rounded-control border border-control px-4 py-3 hover:bg-surface has-checked:border-action has-checked:ring-1 has-checked:ring-action",
              option.hint ? "items-start" : "items-center",
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              // React resets a form after sending it. "defaultChecked" follows
              // the choice, so a reset cannot bring the first option back.
              defaultChecked={value === option.value}
              onChange={() => onChange(option.value)}
              className="mt-1 size-5 shrink-0 accent-action"
            />
            <span>
              {option.label}
              {option.hint ? (
                <span className="block text-base text-ink-soft">{option.hint}</span>
              ) : null}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
