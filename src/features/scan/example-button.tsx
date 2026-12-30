"use client";

import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { exampleLabel } from "@/config/example-label";
import { site } from "@/config/site";
import { useRouter } from "@/i18n/navigation";
import { startWithText } from "./label-store";

export function ExampleButton(props: ComponentProps<typeof Button>) {
  const router = useRouter();

  return (
    <Button
      {...props}
      onClick={() => {
        startWithText(exampleLabel);
        router.push(site.links.result);
      }}
    />
  );
}
