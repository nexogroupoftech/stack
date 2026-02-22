/**
 * Parses a tree-style folder structure string into a flat list of paths.
 *
 * Strips box-drawing characters (├── └── │ ─) and determines nesting depth
 * from the leading whitespace / pipe characters that remain after stripping.
 *
 * Returns an array of objects: { path: string, isDir: boolean }
 */

export interface ParsedEntry {
  path: string;
  isDir: boolean;
}

export function parseStructure(input: string): ParsedEntry[] {
  const lines = input.split("\n");
  const entries: ParsedEntry[] = [];

  // Stack holds the "current directory" at each depth level.
  // stack[0] = root segments, stack[n] = path at depth n
  const stack: string[] = [];

  for (const raw of lines) {
    if (!raw.trim()) continue;

    // 1. Measure raw depth before stripping.
    //    Each "level" of indentation is represented by 4 characters in typical
    //    tree output: "│   " or "    " before the connector "├── " or "└── ".
    //    We count the number of such 4-char groups.
    const stripped = raw
      .replace(/[├└]/g, "")
      .replace(/─/g, "")
      .replace(/│/g, "")
      .replace(/\s{2,}/g, " ") // collapse multiple spaces to one so we can count indent units
      .trimEnd();

    // Count leading spaces in the stripped line to determine depth.
    // We re-derive depth from the ORIGINAL line using box-drawing position.
    const originalStripped = raw.replace(/[├└─│]/g, " ");
    const leadingSpaces = originalStripped.match(/^(\s*)/)?.[1].length ?? 0;
    // Each depth level typically = 4 spaces (or multiples of 4).
    // We use Math.floor to be tolerant of slight variations.
    const depth = Math.floor(leadingSpaces / 4);

    const name = stripped.trim();
    if (!name) continue;

    const isDir = name.endsWith("/");
    const cleanName = isDir ? name.slice(0, -1) : name;

    // Truncate stack to current depth
    stack.length = depth;
    stack[depth] = cleanName;

    const fullPath = stack.slice(0, depth + 1).join("/");

    entries.push({ path: fullPath, isDir });
  }

  return entries;
}
