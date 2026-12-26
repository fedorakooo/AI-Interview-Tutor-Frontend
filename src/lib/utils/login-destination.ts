export function loginDestination(redirect: string | null): string {
  if (!redirect?.startsWith("/") || redirect.startsWith("//") || /[\\\r\n\t]/.test(redirect)) {
    return "/dashboard";
  }
  return redirect;
}
