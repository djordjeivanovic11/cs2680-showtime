// Palettes map short keys (single characters, so sprite rows stay readable,
// or longer names) to packed colours. A film or sequence may derive a
// palette that remaps keys, which recolours every kit asset that uses them.

import { hex } from "./color.js";

/** Build a palette from { key: "#rrggbb" }. */
export function definePalette(map, name = "palette") {
  const packed = new Map();
  for (const [k, v] of Object.entries(map)) packed.set(k, typeof v === "number" ? v : hex(v));
  return {
    name,
    hexes: { ...map },
    keys: [...packed.keys()],
    /** Packed colour of a key, "#hex" or packed number. "." / null = transparent. */
    get(key) {
      if (typeof key === "number") return key;
      if (key === "." || key == null) return 0;
      const c = packed.get(key);
      if (c !== undefined) return c;
      if (key[0] === "#") return hex(key);
      throw new Error(`${name}: unknown palette key "${key}"`);
    },
    /** New palette with some keys overridden (e.g. a dawn grade of a night palette). */
    derive(overrides, newName = `${name}+`) {
      return definePalette({ ...map, ...overrides }, newName);
    },
  };
}
