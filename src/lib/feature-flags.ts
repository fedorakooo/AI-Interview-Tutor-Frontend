const truthy = new Set(["1", "true", "yes", "on"]);

/** NEXT_PUBLIC_FEATURE_* variables. They are read statically so that Next can inline them at build time. */
export const featureFlags = {
  adminOps: () => truthy.has((process.env.NEXT_PUBLIC_FEATURE_ADMIN_OPS ?? "").toLowerCase()),
};
