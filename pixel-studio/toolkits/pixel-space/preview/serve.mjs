// Static server for the preview (ES modules do not load from file://).
// Serves the repo root, so the preview imports the same engine files the
// renderer uses.
//
//   node toolkits/pixel-space/preview/serve.mjs [films/<channel>/<slug>] [--port 4173]
//   -> http://localhost:4173/toolkits/pixel-space/preview/?film=films/<channel>/<slug>

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// The project root: the folder the command runs from when it holds toolkits/pixel-space (a project set up by the
// plugin's init links the toolkit, so this file's real path lies in the plugin); otherwise the repo this file is in.
const HERE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const ROOT = fs.existsSync(path.join(process.cwd(), "toolkits", "pixel-space")) ? process.cwd() : HERE_ROOT;
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
  ".mp4": "video/mp4",
  ".md": "text/plain; charset=utf-8",
};

export function startServer({ port = 4173, quiet = false } = {}) {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, "http://x");
    let rel = decodeURIComponent(url.pathname);
    if (rel.endsWith("/")) rel += "index.html";
    const file = path.join(ROOT, path.normalize(rel));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404).end("not found");
      return;
    }
    const stat = fs.statSync(file);
    const type = TYPES[path.extname(file)] || "application/octet-stream";
    const range = req.headers.range;
    if (range && /^bytes=/.test(range)) {
      // Range requests let <audio> seek in the preview.
      const [a, b] = range.replace("bytes=", "").split("-");
      const start = Number(a);
      const end = b ? Number(b) : stat.size - 1;
      res.writeHead(206, { "Content-Type": type, "Content-Range": `bytes ${start}-${end}/${stat.size}`, "Accept-Ranges": "bytes", "Content-Length": end - start + 1, "Cache-Control": "no-store" });
      fs.createReadStream(file, { start, end }).pipe(res);
      return;
    }
    res.writeHead(200, { "Content-Type": type, "Content-Length": stat.size, "Accept-Ranges": "bytes", "Cache-Control": "no-store" });
    if (req.method === "HEAD") res.end();
    else fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => {
    server.listen(port, "127.0.0.1", () => {
      const actual = server.address().port;
      if (!quiet) console.log(`preview server on http://localhost:${actual}/`);
      resolve({ port: actual, url: `http://localhost:${actual}`, close: () => new Promise((r) => server.close(r)) });
    });
  });
}

if (process.argv[1] && (await import("node:fs")).realpathSync(path.resolve(process.argv[1])) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  const film = argv.find((a) => !a.startsWith("--")) || "films/tests/night-street-spike";
  const pi = argv.indexOf("--port");
  const { url } = await startServer({ port: pi >= 0 ? Number(argv[pi + 1]) : 4173, quiet: true });
  console.log(`open ${url}/toolkits/pixel-space/preview/?film=${film.replace(/\/$/, "")}`);
}
