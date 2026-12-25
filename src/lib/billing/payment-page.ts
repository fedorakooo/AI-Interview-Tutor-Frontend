/** Refuses an address that is not a web page, for example a script. */
export function checkPaymentPage(url: string): string {
  const { protocol } = new URL(url);
  if (protocol !== "https:" && protocol !== "http:") throw new Error("This is not a payment page");
  return url;
}

/** The address must be the one that the Backend has just returned. */
export function openPaymentPage(url: string): void {
  window.location.assign(checkPaymentPage(url));
}
