#!/usr/bin/env node
// One-time setup for pixel-deck: install the plugin's npm packages (pptxgenjs, and @napi-rs/canvas
// for previews) into the plugin folder. With --install-fonts, also copy the bundled OFL fonts
// (Jost, Instrument Sans, Geist Mono) into the user's font folder so PowerPoint and Keynote show
// the deck in its own type instead of a fallback. Fonts are only installed when asked.
//
//   node <plugin>/skills/pixel-deck/scripts/setup.mjs [--install-fonts]

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const PLUGIN = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const need = ["pptxgenjs", "@napi-rs/canvas"].filter((m) => !fs.existsSync(path.join(PLUGIN, "node_modules", m)));
if (need.length) {
  console.log(`installing ${need.join(", ")} in ${PLUGIN}`);
  execFileSync("npm", ["install", "--no-audit", "--no-fund"], { cwd: PLUGIN, stdio: "inherit" });
} else console.log("packages: ok");

if (process.argv.includes("--install-fonts")) {
  const dir = process.platform === "darwin" ? path.join(os.homedir(), "Library", "Fonts")
    : process.platform === "win32" ? null : path.join(os.homedir(), ".local", "share", "fonts");
  if (!dir) {
    console.log(`Windows: open each .ttf in ${path.join(PLUGIN, "fonts")} and click Install.`);
  } else {
    fs.mkdirSync(dir, { recursive: true });
    for (const f of fs.readdirSync(path.join(PLUGIN, "fonts")).filter((f) => f.endsWith(".ttf"))) {
      const to = path.join(dir, f);
      if (fs.existsSync(to)) { console.log(`font: ${f} already installed`); continue; }
      fs.copyFileSync(path.join(PLUGIN, "fonts", f), to);
      console.log(`font: installed ${to}`);
    }
    console.log("Restart PowerPoint or Keynote to pick up new fonts.");
  }
} else {
  console.log("fonts: not installed (add --install-fonts, or set deck.fonts to fonts you have)");
}
