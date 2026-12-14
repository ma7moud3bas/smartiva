import { webSession } from "@/lib/web-session";
export { requireAdmin } from "@/utils/adminAuth";

export async function getSession() {
  return (await webSession()).session;
}
