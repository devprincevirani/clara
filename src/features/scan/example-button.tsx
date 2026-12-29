"use client";

import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { exampleLabel } from "@/config/example-label";
import { site } from "@/config/site";
import { useRouter } from "@/i18n/navigation";
import { saveLabelText } from "./label-text";

export function ExampleButton(props: ComponentProps<typeof Button>) {
  const router = useRouter();

  return (
    <Button
      {...props}
      onClick={() => {
        saveLabelText(exampleLabel);
        router.push(site.links.result);
      }}
    />
  );
}
