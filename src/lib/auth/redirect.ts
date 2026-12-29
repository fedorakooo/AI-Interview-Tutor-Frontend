export const HOME_PATH = "/dashboard";
export const LOGIN_PATH = "/login";

/** Accept only a path of this site, because the value comes from the address of the page. */
export function safeRedirect(target: string | null | undefined): string {
  if (!target?.startsWith("/")) return HOME_PATH;
  const base = "http://site.invalid";
  try {
    const url = new URL(target, base);
    return url.origin === base ? `${url.pathname}${url.search}` : HOME_PATH;
  } catch {
    return HOME_PATH;
  }
}

export function loginPath(target: string): string {
  return `${LOGIN_PATH}?${new URLSearchParams({ redirect: target })}`;
}
