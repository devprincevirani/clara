import { lookup } from "node:dns";
import type { LookupFunction } from "node:net";
import { Agent, fetch as undiciFetch, type RequestInit } from "undici";
import { isPublicAddress, readPublicUrl } from "./public-address";

/** Refuses a name that points to a private address, at the moment we connect. */
const publicLookup: LookupFunction = (hostname, options, callback) => {
  lookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error, "", 0);
    const allowed = addresses.filter(({ address }) => isPublicAddress(address));
    const first = allowed[0];
    if (!first) {
      return callback(new Error("This address is not on the public internet."), "", 0);
    }
    if (options.all) return callback(null, allowed);
    callback(null, first.address, first.family);
  });
};

const agent = new Agent({ connect: { lookup: publicLookup } });

/**
 * Like fetch, for addresses that an admin typed. It reaches only the public
 * internet and does not follow redirects, which could lead somewhere else.
 */
export const publicFetch = (async (input: string | URL, init?: RequestInit) => {
  const url = new URL(input);
  if (!readPublicUrl(url.origin)) {
    throw new Error("This address is not on the public internet.");
  }
  return undiciFetch(url, { ...init, dispatcher: agent, redirect: "error" });
}) as unknown as typeof fetch;
