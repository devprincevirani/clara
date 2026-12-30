"use client";

import { useTranslations } from "next-intl";
import {
  createContext,
  startTransition,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { site } from "@/config/site";
import { useRouter } from "@/i18n/navigation";
import { needsCheck } from "../check/label-rows";
import { startWithPhoto } from "../label-store";
import { ScanScreen, type ScanState } from "./scan-screen";
import { sendPhoto } from "./send-photo";
import { shrinkPhoto } from "./shrink-photo";

type Scan = {
  /** Reads a photo and goes to the result. Every photo button calls this. */
  read: (photo: File) => void;
  /** True while the text box on the home page is open. */
  typing: boolean;
  setTyping: (open: boolean) => void;
};

const ScanContext = createContext<Scan | null>(null);

export function useScan() {
  const value = useContext(ScanContext);
  if (!value) throw new Error("useScan needs a ScanProvider.");
  return value;
}

/**
 * The way from a photo to the result, the same from every page: make the photo
 * smaller, let the AI read it, then show the result. Only when words were hard
 * to read does the shopper check them first.
 */
export function ScanProvider({ children }: { children: ReactNode }) {
  const t = useTranslations("photo");
  const router = useRouter();
  const [state, setState] = useState<ScanState>({ step: "idle" });
  const [typing, setTyping] = useState(false);
  const request = useRef<AbortController>(null);

  const scan = useMemo<Scan>(() => {
    async function read(file: File) {
      request.current?.abort();
      const controller = new AbortController();
      request.current = controller;
      setState({ step: "reading", url: null });

      let photo: Blob;
      try {
        photo = await shrinkPhoto(file);
      } catch {
        if (!controller.signal.aborted) setState({ step: "problem", problem: "file" });
        return;
      }
      if (controller.signal.aborted) return;
      const url = URL.createObjectURL(photo);
      setState({ step: "reading", url });

      const answer = await sendPhoto(photo, controller.signal);
      if (controller.signal.aborted || answer.status !== "read") {
        URL.revokeObjectURL(url);
        // Cancelled: the screen has already moved on.
        if (!controller.signal.aborted && answer.status !== "read") {
          setState({ step: "problem", problem: answer.status });
        }
        return;
      }

      const { text, unclear, cutOff } = answer;
      startWithPhoto(text, { unclear, cutOff, checked: false }, url);
      startTransition(() => {
        router.push(
          needsCheck(text, { unclear, cutOff }) ? site.links.check : site.links.result,
        );
        setTyping(false);
        setState({ step: "idle" });
      });
      // The next label can be explained on the page that is already open.
      window.scrollTo(0, 0);
    }
    return { read, typing, setTyping };
  }, [router, typing]);

  function close() {
    request.current?.abort();
    setState({ step: "idle" });
  }

  return (
    <ScanContext value={scan}>
      {children}
      <ScanScreen
        state={state}
        title={state.step === "problem" ? t("problemTitle") : t("reading")}
        onPhoto={scan.read}
        onClose={close}
        onType={() => {
          close();
          setTyping(true);
          router.push(site.links.home);
        }}
      />
    </ScanContext>
  );
}
