/** Strip // and block comments that appear outside JSON strings. */
export function stripJsonComments(text: string): string {
  let out = "";
  let inString = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1] ?? "";
    if (inString) {
      out += ch;
      if (ch === "\\") {
        out += next;
        i++;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
      out += ch;
      continue;
    }
    if (ch === "/" && next === "/") {
      while (i < text.length && text[i] !== "\n") i++;
      out += "\n";
      continue;
    }
    if (ch === "/" && next === "*") {
      i += 2;
      while (i < text.length && !(text[i] === "*" && text[i + 1] === "/")) i++;
      i++; // consume '/'
      out += " ";
      continue;
    }
    out += ch;
  }
  return out;
}

/** Remove commas that directly precede } or ] outside strings. */
export function removeTrailingCommas(text: string): string {
  let out = "";
  let inString = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      out += ch;
      if (ch === "\\") {
        out += text[i + 1] ?? "";
        i++;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
      out += ch;
      continue;
    }
    if (ch === ",") {
      let j = i + 1;
      while (j < text.length && /[\s]/.test(text[j])) j++;
      if (text[j] === "}" || text[j] === "]") {
        continue; // drop the comma
      }
    }
    out += ch;
  }
  return out;
}

export type SettingsObject = Record<string, unknown>;

export function parseSettings(text: string): SettingsObject {
  const cleaned = removeTrailingCommas(stripJsonComments(text));
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch (err) {
    throw new Error(
      `Could not parse settings JSON: ${err instanceof Error ? err.message : String(err)}`
    );
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Settings must be a JSON object at the top level.");
  }
  return parsed as SettingsObject;
}

export function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (value !== null && typeof value === "object") {
    const sorted: SettingsObject = {};
    for (const key of Object.keys(value as SettingsObject).sort()) {
      sorted[key] = canonical((value as SettingsObject)[key]);
    }
    return sorted;
  }
  return value;
}

export function stringifySettings(obj: SettingsObject): string {
  return JSON.stringify(canonical(obj), null, 2) + "\n";
}

export interface SettingsDiff {
  onlyInMine: string[];
  onlyInTheirs: string[];
  different: string[];
  sameCount: number;
}

export function diffSettings(mine: SettingsObject, theirs: SettingsObject): SettingsDiff {
  const onlyInMine: string[] = [];
  const onlyInTheirs: string[] = [];
  const different: string[] = [];
  let sameCount = 0;
  for (const key of Object.keys(mine)) {
    if (!(key in theirs)) onlyInMine.push(key);
    else if (JSON.stringify(canonical(mine[key])) !== JSON.stringify(canonical(theirs[key]))) {
      different.push(key);
    } else {
      sameCount++;
    }
  }
  for (const key of Object.keys(theirs)) {
    if (!(key in mine)) onlyInTheirs.push(key);
  }
  const sorted = (arr: string[]) => arr.sort((a, b) => a.localeCompare(b));
  return {
    onlyInMine: sorted(onlyInMine),
    onlyInTheirs: sorted(onlyInTheirs),
    different: sorted(different),
    sameCount,
  };
}

export function formatTeamDiff(diff: SettingsDiff): string {
  const section = (title: string, keys: string[]) =>
    keys.length ? `${title}:\n${keys.map((k) => `  - ${k}`).join("\n")}\n` : "";
  const parts = [
    `Same settings: ${diff.sameCount}`,
    ``,
    section("Only in my settings", diff.onlyInMine),
    section("Only in the team file", diff.onlyInTheirs),
    section("Different values (values are not shown)", diff.different),
  ];
  return (
    parts.join("\n") +
    (diff.onlyInMine.length || diff.onlyInTheirs.length || diff.different.length
      ? ""
      : "No differences found.\n")
  );
}

/** Deep-merge overlay onto base; overlay scalars/arrays win. */
export function mergeSettings(base: SettingsObject, overlay: SettingsObject): SettingsObject {
  const out: SettingsObject = { ...base };
  for (const [key, value] of Object.entries(overlay)) {
    const existing = out[key];
    if (
      existing !== null &&
      typeof existing === "object" &&
      !Array.isArray(existing) &&
      value !== null &&
      typeof value === "object" &&
      !Array.isArray(value)
    ) {
      out[key] = mergeSettings(existing as SettingsObject, value as SettingsObject);
    } else {
      out[key] = value;
    }
  }
  return out;
}
