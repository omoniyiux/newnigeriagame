// MapLibre 6 runs map tiles through a web worker. Serve the published worker file from /public
// so the bundler does not need to understand it. Runs before dev and build.
import { copyFileSync, mkdirSync } from "node:fs";
mkdirSync(new URL("../public/vendor/", import.meta.url), { recursive: true });
copyFileSync(new URL("../node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url), new URL("../public/vendor/maplibre-gl-worker.mjs", import.meta.url));
console.log("copied maplibre-gl-worker.mjs to public/vendor");
