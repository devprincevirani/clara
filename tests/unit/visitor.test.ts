import { expect, it } from "vitest";
import { addressOf } from "@/features/scan/visitor";

const from = (address: string) => addressOf(new Headers({ "x-forwarded-for": address }));

it("takes the address that the nearest server wrote", () => {
  expect(from("203.0.113.7")).toBe("203.0.113.7");
  expect(from("made-up, 203.0.113.7")).toBe("203.0.113.7");
  expect(addressOf(new Headers())).toBe("");
});

it("counts all addresses of one IPv6 connection as one", () => {
  expect(from("2001:db8:1:2:aaaa::1")).toBe(from("2001:DB8:1:2:bbbb:0:0:2"));
  expect(from("2001:db8::1")).toBe(from("2001:db8::ffff"));
  expect(from("2001:db8:1:2::1")).not.toBe(from("2001:db8:1:3::1"));
  expect(from("::ffff:203.0.113.7")).toBe("::ffff:203.0.113.7");
});
