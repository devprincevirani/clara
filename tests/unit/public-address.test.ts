import { describe, expect, it } from "vitest";
import { isPublicAddress, readPublicUrl } from "@/lib/public-address";
import { publicFetch } from "@/lib/public-fetch";

describe("isPublicAddress", () => {
  it.each(["8.8.8.8", "172.32.0.1", "100.128.0.1", "2606:4700::1111"])(
    "accepts %s",
    (address) => expect(isPublicAddress(address)).toBe(true),
  );

  it.each([
    "127.0.0.1",
    "0.0.0.0",
    "10.1.2.3",
    "172.16.0.1",
    "172.31.255.255",
    "192.168.1.1",
    "100.64.0.1",
    "169.254.169.254", // where cloud servers keep their secrets
    "224.0.0.1",
    "255.255.255.255",
    "::",
    "::1",
    "::ffff:127.0.0.1",
    "fd00::1",
    "fe80::1",
    "2002:7f00:1::",
    "not an address",
  ])("refuses %s", (address) => expect(isPublicAddress(address)).toBe(false));
});

describe("readPublicUrl", () => {
  it("accepts a public https address and removes the last slash", () => {
    expect(readPublicUrl("https://api.example.com/v1/")).toBe("https://api.example.com/v1");
  });

  it.each([
    "http://api.example.com/v1",
    "https://localhost/v1",
    "https://127.0.0.1/v1",
    "https://2130706433/v1", // 127.0.0.1 written as one number
    "https://0x7f.1/v1",
    "https://[::1]/v1",
    "https://192.168.1.10:8443/v1",
    "https://name:password@api.example.com/v1",
    "https://api.example.com/v1?key=1",
    "file:///etc/passwd",
    "api.example.com",
    "",
  ])("refuses %s", (value) => expect(readPublicUrl(value)).toBeNull());
});

describe("publicFetch", () => {
  it("refuses a private address before it connects", async () => {
    await expect(publicFetch("https://127.0.0.1/v1")).rejects.toThrow("public internet");
  });

  it("refuses a name that leads to this computer", async () => {
    // "localhost." passes a simple check of the name, but not the lookup.
    const error = await publicFetch("https://localhost./v1").catch((reason) => reason);
    expect(String(error.cause)).toContain("public internet");
  });
});
