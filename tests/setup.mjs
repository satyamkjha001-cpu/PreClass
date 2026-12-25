// "server-only" throws when loaded outside Next.js. In tests, replace it with
// the empty module that Next.js itself uses on the server.
import { registerHooks } from "node:module";

const emptyModule = new URL(
  "../node_modules/server-only/empty.js",
  import.meta.url,
).href;

registerHooks({
  resolve(specifier, context, nextResolve) {
    return specifier === "server-only"
      ? { url: emptyModule, format: "commonjs", shortCircuit: true }
      : nextResolve(specifier, context);
  },
});
