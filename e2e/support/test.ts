import { test as base } from "@playwright/test";
import { FakeBackend } from "./backend";

export const test = base.extend<{ backend: FakeBackend }>({
  backend: async ({ context, page }, provide) => {
    const backend = new FakeBackend(context);
    await backend.install(page);
    await provide(backend);
  },
});

export { expect } from "@playwright/test";
