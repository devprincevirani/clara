"use client";

import {
  createContext,
  startTransition,
  useContext,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { site } from "@/config/site";
import { useRouter } from "@/i18n/navigation";
import { needsCheck } from "../check/label-rows";
import { startWithPhoto } from "../label-store";
import { ScanScreen, type ScanPhoto, type ScanState } from "./scan-screen";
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
  const router = useRouter();
  const [state, setState] = useState<ScanState>({
    left: "cancel",
    photo: null,
    problem: null,
  });
  const [typing, setTyping] = useState(false);
  const request = useRef<AbortController>(null);
  /** The address of a photo that did not become a list. */
  const unused = useRef<string>(null);
  const open = state.left === null;

  const scan = useMemo<Scan>(() => {
    function forgetPhoto() {
      if (unused.current) URL.revokeObjectURL(unused.current);
      unused.current = null;
    }

    async function read(file: File) {
      request.current?.abort();
      const controller = new AbortController();
      request.current = controller;
      setState({ left: null, photo: null, problem: null });

      let photo: ScanPhoto;
      let blob: Blob;
      try {
        const small = await shrinkPhoto(file);
        if (controller.signal.aborted) return;
        blob = small.photo;
        forgetPhoto();
        photo = { ...small, url: URL.createObjectURL(blob) };
        unused.current = photo.url;
      } catch {
        if (controller.signal.aborted) return;
        setState({ left: null, photo: null, problem: "file" });
        return;
      }
      setState({ left: null, photo, problem: null });

      const answer = await sendPhoto(blob, controller.signal);
      // Cancelled: the screen has already moved on.
      if (controller.signal.aborted) return;
      if (answer.status !== "read") {
        const max = answer.status === "visitorLimit" ? answer.max : undefined;
        setState({ left: null, photo, problem: answer.status, max });
        return;
      }

      const { text, unclear, cutOff } = answer;
      // From now on the list keeps the photo.
      unused.current = null;
      startWithPhoto(text, { unclear, cutOff, checked: false }, photo.url);
      startTransition(() => {
        router.push(
          needsCheck(text, { unclear, cutOff }) ? site.links.check : site.links.result,
        );
        setTyping(false);
        setState({ left: "answer", photo, problem: null });
      });
      // The next label can be explained on the page that is already open.
      window.scrollTo(0, 0);
    }
    return { read, typing, setTyping };
  }, [router, typing]);

  function cancel() {
    request.current?.abort();
    setState((now) => ({ ...now, left: "cancel" }));
  }

  // Back opens another page. The screen must not stay over it.
  const onBack = useEffectEvent(cancel);
  useEffect(() => {
    if (!open) return;
    const listener = () => onBack();
    window.addEventListener("popstate", listener);
    return () => window.removeEventListener("popstate", listener);
  }, [open]);

  return (
    <ScanContext value={scan}>
      {children}
      <ScanScreen
        state={state}
        onPhoto={scan.read}
        onClose={cancel}
        onType={() => {
          request.current?.abort();
          startTransition(() => {
            router.push(site.links.home);
            setTyping(true);
            setState((now) => ({ ...now, left: "typing" }));
          });
        }}
      />
    </ScanContext>
  );
}
