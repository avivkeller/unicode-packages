import path from "node:path";
import { packInts, packMap } from "@internal/helpers/tables";

// Shorter data is smaller as a literal than as a call to unpack it
const PACKED_LENGTH = 32;
const HELPERS = ["unpackInts", "unpackMap"];

/** @returns {import("rolldown").Plugin} */
export function generatedData() {
  return {
    name: "generated-data",
    async load(id) {
      if (path.basename(id) === "generate.mjs") {
        return serializeModule(await import(id));
      }
    },
  };
}

// Minified, a reference is about this long, and a declaration this much more
// than its value
const REFERENCE_LENGTH = 3;
const DECLARATION_LENGTH = 10;

/**
 * A default export, if any, is an object whose properties are more exports.
 * Equal objects are written once where that is shorter.
 */
export function serializeModule(namespace) {
  const { default: computed = {}, ...named } = namespace;
  if (computed?.constructor !== Object) {
    throw new TypeError("The default export must be a plain object");
  }
  const entries = Object.entries(named);
  for (const [name, value] of Object.entries(computed)) {
    if (Object.hasOwn(named, name)) throw new Error(`Duplicate export ${name}`);
    entries.push([name, value]);
  }

  // Each object's source with its contents written out identifies equal ones
  const sources = new Map();
  const counts = new Map();
  const pending = new Set();
  const measure = (value) => {
    if (!isObject(value)) return toSource(value, measure);
    let source = sources.get(value);
    if (source === undefined) {
      if (pending.has(value)) throw new TypeError("Cannot serialize a cycle");
      pending.add(value);
      source = toSource(value, measure);
      pending.delete(value);
      sources.set(value, source);
    }
    counts.set(source, (counts.get(source) ?? 0) + 1);
    return source;
  };
  for (const [, value] of entries) measure(value);

  const names = new Map();
  for (const [name, value] of entries) {
    const source = sources.get(value);
    if (source !== undefined && !names.has(source)) names.set(source, name);
  }
  const exportNames = new Set(names.values());
  const isWorthSharing = (source) => {
    const count = counts.get(source);
    const saved = (count - 1) * source.length;
    return saved > DECLARATION_LENGTH + count * REFERENCE_LENGTH;
  };
  const declared = new Set();
  let hoisted = 0;
  let code = "";

  const declare = (value) => {
    const source = sources.get(value);
    const name = names.get(source);
    if (!declared.has(source)) {
      const literal = toSource(value, nested);
      declared.add(source);
      code += `${exportNames.has(name) ? "export " : ""}const ${name} = ${literal};\n`;
    }
    return name;
  };
  const nested = (value) => {
    const source = sources.get(value);
    // Not measured: a primitive, or the [key, value] of a Map
    if (source === undefined) return toSource(value, nested);
    if (!names.has(source)) {
      if (!isWorthSharing(source)) return toSource(value, nested);
      names.set(source, `$${hoisted++}`);
    }
    return declare(value);
  };

  for (const [name, value] of entries) {
    if (!isObject(value)) {
      code += `export const ${name} = ${toSource(value, nested)};\n`;
    } else if (names.get(sources.get(value)) === name) {
      declare(value);
    } else {
      code += `export const ${name} = ${declare(value)};\n`;
    }
  }

  const helpers = HELPERS.filter((name) => code.includes(`${name}(`));
  const imports = helpers.length
    ? `import { ${helpers.join(", ")} } from "@internal/helpers/tables";\n`
    : "";
  return imports + code;
}

function isObject(value) {
  return typeof value === "object" && value !== null;
}

function toSource(value, nested) {
  if (value instanceof Map) {
    const packed = value.size >= PACKED_LENGTH ? packMap(value) : undefined;
    return packed
      ? `/* @__PURE__ */ unpackMap(${packed.map((part) => JSON.stringify(part))})`
      : `/* @__PURE__ */ new Map(${toSource([...value], nested)})`;
  }
  if (value instanceof Set) {
    return `/* @__PURE__ */ new Set(${toSource([...value], nested)})`;
  }
  if (Array.isArray(value)) {
    const isLong = value.length >= PACKED_LENGTH && !value.includes(undefined);
    if (isLong && value.every(Number.isSafeInteger)) {
      return `/* @__PURE__ */ unpackInts(${JSON.stringify(packInts(value))})`;
    }
    if (
      isLong &&
      value.every((item) => typeof item === "string" && !item.includes("\t"))
    ) {
      return `/* @__PURE__ */ ${JSON.stringify(value.join("\t"))}.split("\t")`;
    }
    return `[${value.map(nested).join(",")}]`;
  }
  if (value?.constructor === Object) {
    const entries = Object.entries(value).map(
      ([key, item]) => `${JSON.stringify(key)}:${nested(item)}`,
    );
    return `{${entries.join(",")}}`;
  }
  if (
    typeof value === "string" ||
    typeof value === "boolean" ||
    value === null
  ) {
    return JSON.stringify(value);
  }
  if (Number.isFinite(value)) return String(value);
  throw new TypeError(`Cannot serialize ${String(value)}`);
}
