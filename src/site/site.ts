export const SITE_URL = "https://cookiesforai.app";
export const SITE_NAME = "CookiesForAI";

/** A site path as a full cookiesforai.app URL. */
export function absolute(path: string) {
  return new URL(path, SITE_URL).toString();
}
