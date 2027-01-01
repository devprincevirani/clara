import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import type { Visitor } from "./photo-limit";

/** Named on the privacy page. */
const cookieName = "clara-visitor";
const day = 24 * 60 * 60;

/**
 * An IPv6 connection owns many addresses. They share the first half, so only
 * that counts.
 */
function connectionOf(address: string) {
  if (!address.includes(":") || address.includes(".")) return address;
  const [start = "", end] = address.toLowerCase().split("::");
  const left = start.split(":").filter(Boolean);
  const right = end?.split(":").filter(Boolean) ?? [];
  const zeros = Array<string>(Math.max(0, 8 - left.length - right.length)).fill("0");
  return [...left, ...zeros, ...right].slice(0, 4).join(":");
}

/**
 * The internet address of a request. Vercel writes this header itself. With
 * other hosting, the last entry is the one from the nearest server.
 */
export function addressOf(headers: Headers) {
  const address = headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "";
  return connectionOf(address);
}

/** Knows a shopper again for one day, by a random number in a cookie. */
export async function readVisitor(request: Request): Promise<Visitor> {
  const store = await cookies();
  const known = z.uuid().safeParse(store.get(cookieName)?.value);
  const id = known.data ?? randomUUID();
  if (!known.success) {
    store.set(cookieName, id, {
      httpOnly: true,
      sameSite: "strict",
      secure: new URL(request.url).protocol === "https:",
      maxAge: day,
      path: "/api/scan",
    });
  }
  return { id, address: addressOf(request.headers) };
}
