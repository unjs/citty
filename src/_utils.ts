import type { ArgsDef, CommandDef, Resolvable } from "./types.ts";

export function toArray(val: any) {
  if (Array.isArray(val)) {
    return val;
  }
  return val === undefined ? [] : [val];
}

export function formatLineColumns(lines: string[][], linePrefix = "") {
  const maxLength: number[] = [];
  for (const line of lines) {
    for (const [i, element] of line.entries()) {
      maxLength[i] = Math.max(maxLength[i] || 0, element.length);
    }
  }
  return lines
    .map((l) =>
      l.map((c, i) => linePrefix + c[i === 0 ? "padStart" : "padEnd"](maxLength[i]!)).join("  "),
    )
    .join("\n");
}

export function resolveValue<T>(input: Resolvable<T>): T | Promise<T> {
  return typeof input === "function" ? (input as any)() : input;
}

export class CLIError extends Error {
  code: string | undefined;
  constructor(message: string, code?: string) {
    super(message);
    this.name = "CLIError";
    this.code = code;
  }
}

export async function resolveBuiltinFlags<T extends ArgsDef>(
  cmd: CommandDef<T>,
  parent?: CommandDef<T>,
  resolvedCmdArgs?: ArgsDef,
): Promise<{ help: string[]; version: string[] }> {
  const userNames = new Set<string>();
  const userAliases = new Set<string>();

  const collectArgsDef = (argsDef: ArgsDef) => {
    for (const [name, def] of Object.entries(argsDef)) {
      userNames.add(name);
      for (const alias of toArray((def as any).alias)) {
        userAliases.add(alias);
      }
    }
  };

  if (parent) {
    collectArgsDef(await resolveValue(parent.args || ({} as ArgsDef)));
  }
  collectArgsDef(resolvedCmdArgs ?? (await resolveValue(cmd.args || ({} as ArgsDef))));

  return {
    help: getBuiltinFlags("help", "h", userNames, userAliases),
    version: getBuiltinFlags("version", "v", userNames, userAliases),
  };
}

function getBuiltinFlags(
  long: string,
  short: string,
  userNames: Set<string>,
  userAliases: Set<string>,
): string[] {
  const hasLong = userNames.has(long) || userAliases.has(long);
  if (hasLong) {
    return [];
  }
  const hasShort = userNames.has(short) || userAliases.has(short);
  if (hasShort) {
    return [`--${long}`];
  }
  return [`--${long}`, `-${short}`];
}
