// Package only Vite's public output. The Function bundler embeds the JSON.
import { readFile, readdir, writeFile } from "node:fs/promises";
import { extname } from "node:path";
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".svg": "image/svg+xml",
};
const files = {};
for (const path of [
  "index.html",
  "icon.svg",
  "neon-logo-light-mono.svg",
  "neon-logo-dark-mono.svg",
  ...(await readdir("dist/assets")).map((name) => "assets/" + name),
]) {
  const type = types[extname(path)];
  if (!type) throw Error("Missing MIME type for " + path);
  files["/" + path] = {
    type,
    data: (await readFile("dist/" + path)).toString("base64"),
  };
}
await writeFile("backend/site.generated.json", JSON.stringify(files));
