import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // The application imports through the "@/" alias from tsconfig; tests have
    // to resolve it the same way or a component that uses it cannot be tested.
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
});
