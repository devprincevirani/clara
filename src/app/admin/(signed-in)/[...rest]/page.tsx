import { notFound } from "next/navigation";

/** Any staff address that does not exist shows our own "not found" page. */
export default function UnknownStaffPage() {
  notFound();
}
