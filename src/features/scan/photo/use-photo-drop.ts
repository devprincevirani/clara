import { useEffect, useEffectEvent, useState } from "react";

const hasFiles = (data: DataTransfer | null) => Boolean(data?.types.includes("Files"));

/**
 * On a computer a photo can be dropped on the page or pasted, without a click.
 * Returns true while a file is held above the page.
 */
export function usePhotoDrop(onPhoto: (file: File) => void) {
  const [holding, setHolding] = useState(false);
  const send = useEffectEvent(onPhoto);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };

    window.addEventListener(
      "dragover",
      (event) => {
        if (!hasFiles(event.dataTransfer)) return;
        event.preventDefault();
        setHolding(true);
      },
      options,
    );
    window.addEventListener(
      "dragleave",
      // Without a related target the file has left the window.
      (event) => event.relatedTarget === null && setHolding(false),
      options,
    );
    window.addEventListener(
      "drop",
      (event) => {
        if (!hasFiles(event.dataTransfer)) return;
        event.preventDefault();
        setHolding(false);
        const file = event.dataTransfer?.files[0];
        if (file) send(file);
      },
      options,
    );
    window.addEventListener(
      "paste",
      (event) => {
        // Text goes into the field as always. Only a picture is for us.
        const file = event.clipboardData?.files[0];
        if (!file?.type.startsWith("image/")) return;
        event.preventDefault();
        send(file);
      },
      options,
    );
    return () => controller.abort();
  }, []);

  return holding;
}
