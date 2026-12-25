/** Writes the rendered page into dist/index.html so it reads without JavaScript. */
import fs from "node:fs";
import { build } from "vite";
await build({ logLevel: "error", build: { ssr: "src/prerender.jsx", outDir: "node_modules/.prerender", emptyOutDir: true, copyPublicDir: false } });
const { render } = await import(new URL("../node_modules/.prerender/prerender.js", import.meta.url));
const html = fs.readFileSync("dist/index.html", "utf8");
if (!html.includes('<div id="root"></div>')) throw new Error("root element not found in dist/index.html");
fs.writeFileSync("dist/index.html", html.replace('<div id="root"></div>', () => `<div id="root">${render()}</div>`));
console.log("prerendered dist/index.html");
