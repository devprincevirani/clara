import { site } from "@/config/site";

export function Logo() {
  return (
    <span className="text-[1.75rem] font-extrabold tracking-tight">{site.name}</span>
  );
}
