/** Keeps the key while the request stays the same, so a second try after a lost answer creates nothing new. */
export function createKeyKeeper(): (request: unknown) => string {
  let last: { request: string; key: string } | null = null;
  return (request) => {
    const serialized = JSON.stringify(request);
    if (last?.request !== serialized) last = { request: serialized, key: crypto.randomUUID() };
    return last.key;
  };
}
