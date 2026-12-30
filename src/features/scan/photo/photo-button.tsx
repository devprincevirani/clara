"use client";

import { useRef, type ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { useReady } from "@/lib/use-ready";

type PhotoButtonProps = Omit<ComponentProps<typeof Button>, "onClick" | "asChild"> & {
  /** Opens the camera of a phone at once, without choosing a file. */
  camera?: boolean;
  onPhoto: (file: File) => void;
};

export function PhotoButton({ camera, onPhoto, ...props }: PhotoButtonProps) {
  const input = useRef<HTMLInputElement>(null);
  const ready = useReady();

  return (
    <>
      <Button
        {...props}
        disabled={!ready}
        onClick={(event) => {
          // Safari does not do this itself. After "Cancel" we come back here.
          event.currentTarget.focus();
          input.current?.click();
        }}
      />
      <input
        ref={input}
        type="file"
        accept="image/*"
        capture={camera ? "environment" : undefined}
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          // Empty again, so that the same photo can be chosen twice.
          event.target.value = "";
          if (file) onPhoto(file);
        }}
      />
    </>
  );
}
