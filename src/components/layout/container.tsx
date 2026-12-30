import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** Keeps the same left and right edges on every page. */
export function Container({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("w-full px-gutter", className)}
      {...props}
    />
  );
}
