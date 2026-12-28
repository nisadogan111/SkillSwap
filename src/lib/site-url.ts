import { resolveAuthUrl } from "@/lib/auth-url";

export function getSiteUrl() {
  return resolveAuthUrl();
}
