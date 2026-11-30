import * as cldr from "@internal/build/sources/cldr";
import {
  canonicalId,
  Compiler,
  inverseId,
  registeredIds,
} from "./compiler/compile.mjs";
import { scriptNames, scriptRanges } from "./compiler/properties.mjs";
import { CHILDREN, COMPOUND, RULES, TYPE } from "./format.mjs";

export const VERSION = await cldr.version();

// As in ICU's Any-Latin, each script uses "<script name>-Latin" if it exists
const names = scriptNames();
const scriptTransforms = new Map();
for (const [code, set] of scriptRanges()) {
  if (set.isEmpty || code === "Latn") continue;
  const id = canonicalId(`${names.get(code)}-Latin`);
  if (id !== undefined) scriptTransforms.set(code, id);
}
const anyLatinIds = [...new Set(scriptTransforms.values())].sort();

// Also Traditional Chinese readings, and Latin-ASCII for toLatin's `ascii`
const forward = [...anyLatinIds, "Hant-Latn", "Latin-ASCII"];
const compiler = new Compiler();
const hasRules = (node) =>
  node[TYPE] === RULES ||
  (node[TYPE] === COMPOUND && node[CHILDREN].some(hasRules));
const ids = new Set(forward);
for (const id of forward) {
  const inverse = inverseId(id);
  if (inverse !== undefined && hasRules(compiler.compile(inverse))) {
    ids.add(inverse);
  }
}

export const TRANSFORMS = {};
for (const id of [...ids].sort()) TRANSFORMS[id] = compiler.compile(id);

export const ANY_LATIN = anyLatinIds.map((id) => TRANSFORMS[id]);

// "Cyrillic-Latin" is CYRILLIC_LATIN
export default Object.fromEntries(
  Object.entries(TRANSFORMS).map(([id, transform]) => [
    id.toUpperCase().replace(/\W/g, "_"),
    transform,
  ]),
);

const scriptValue = (code) => {
  if (code === "Zyyy" || code === "Zinh") return 0;
  const id = scriptTransforms.get(code);
  return id === undefined ? 1 : 2 + anyLatinIds.indexOf(id);
};
const ranges = [];
for (const [code, set] of scriptRanges()) {
  for (const [start] of set.ranges()) ranges.push([start, scriptValue(code)]);
}
ranges.sort((a, b) => a[0] - b[0]);
const starts = [];
const values = [];
for (const [start, value] of ranges) {
  if (values.at(-1) === value) continue;
  starts.push(start);
  values.push(value);
}
export const SCRIPT_RUNS = [starts, values];

export const ALIASES = new Map();
for (const [alias, { id }] of registeredIds()) {
  if (ids.has(id)) ALIASES.set(alias, id);
}
