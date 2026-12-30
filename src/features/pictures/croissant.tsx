"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

/** What some browsers tell about the device and the connection. */
type Device = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean; effectiveType?: string };
};

/** Programs that draw with the processor when there is no graphics chip. */
const drawnByProcessor = /swiftshader|llvmpipe|softpipe|software|basic render/i;

/** Without a graphics chip the processor draws, and then the page is slow. */
function hasGraphicsChip() {
  const context = document
    .createElement("canvas")
    .getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  if (!context) return false;
  // Chrome says yes above even without a chip, so the name is checked too.
  const names = context.getExtension("WEBGL_debug_renderer_info");
  const name = context.getParameter(names?.UNMASKED_RENDERER_WEBGL ?? context.RENDERER);
  context.getExtension("WEBGL_lose_context")?.loseContext();
  return !drawnByProcessor.test(String(name));
}

/** The photo is enough on a slow connection or a simple device. */
function canShow3d() {
  const { deviceMemory = 8, connection } = navigator as Device;
  const slow = /2g|3g/.test(connection?.effectiveType ?? "");
  return deviceMemory > 2 && !connection?.saveData && !slow && hasGraphicsChip();
}

/** Runs when the page is loaded and the browser has nothing else to do. */
function whenIdle(run: () => void, signal: AbortSignal) {
  const idle = () => {
    // Safari has no requestIdleCallback.
    if ("requestIdleCallback" in window) window.requestIdleCallback(run);
    else setTimeout(run, 200);
  };
  if (document.readyState === "complete") idle();
  else window.addEventListener("load", idle, { signal, once: true });
}

type CroissantProps = {
  /** Larger than 1 brings it closer. */
  fit?: number;
  className?: string;
};

/**
 * A real croissant that turns. First there is only a photo of it, and the 3D
 * comes later. It fills the nearest box that has "relative".
 */
export function Croissant({ fit = 1.3, className }: CroissantProps) {
  const t = useTranslations("pictures");
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    whenIdle(async () => {
      if (signal.aborted || !canvas.current || !canShow3d()) return;
      try {
        const { showCroissant } = await import("./croissant-scene");
        const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const onSlow = () => {
          controller.abort();
          setReady(false);
        };
        await showCroissant(canvas.current, { fit, spin: 0.22, calm, onSlow }, signal);
        setReady(true);
      } catch {
        // No 3D on this device. The photo stays.
      }
    }, signal);
    return () => controller.abort();
  }, [fit]);

  return (
    <div className={cn("absolute inset-0", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- already small, see scripts/make-pictures.ts */}
      <img
        src="/pictures/croissant/still.webp"
        alt={ready ? "" : t("croissantStill")}
        fetchPriority="high"
        className={cn(
          "absolute inset-0 size-full object-contain transition-opacity delay-150 duration-400",
          ready && "opacity-0",
        )}
      />
      <canvas
        ref={canvas}
        role="img"
        aria-label={t("croissant")}
        aria-hidden={!ready}
        className={cn(
          "absolute inset-0 size-full touch-pan-y transition-opacity duration-500",
          !ready && "opacity-0",
        )}
      />
    </div>
  );
}
