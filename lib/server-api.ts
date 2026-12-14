import "server-only";
import { headers } from "next/headers";
import { apiOrigin, internalHeaders } from "@/lib/api-proxy";

export async function getStoreApi(path: string) {
  const host = (await headers()).get("host");
  return fetch(apiOrigin() + path, { headers: internalHeaders(host), cache: "no-store" });
}
