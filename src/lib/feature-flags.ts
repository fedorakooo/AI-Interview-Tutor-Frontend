const truthy = new Set(["1", "true", "yes", "on"]);

// Next.js requires static references to inline these flags at build time.
export const featureFlags = {
  adminOps: () => truthy.has((process.env.NEXT_PUBLIC_FEATURE_ADMIN_OPS ?? "").toLowerCase()),
};
