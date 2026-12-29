import { notFound } from "next/navigation";

/** Sends every unknown address to our own "page not found" screen. */
export default function UnknownPage() {
  notFound();
}
