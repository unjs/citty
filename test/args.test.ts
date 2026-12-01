import { describe, it, expect } from "vitest";
import { parseArgs } from "../src/args.ts";
import type { ArgsDef } from "../src/types.ts";

describe("args", () => {
  it.each([
    [[], {}, { _: [] }],
    /**
     * String
     */
    [["--name", "John"], { name: { type: "string" } }, { name: "John", _: [] }],
    [[], { name: { type: "string", default: "John" } }, { name: "John", _: [] }],
    [["--name", "Jane"], { name: { type: "string", default: "John" } }, { name: "Jane", _: [] }],
    [["-n", "Jane"], { name: { type: "string", alias: "n" } }, { name: "Jane", n: "Jane", _: [] }],
    /**
     * Boolean
     */
    [["--force"], { force: { type: "boolean" } }, { force: true, _: [] }],
    [["-f"], { force: { alias: "f", type: "boolean" } }, { force: true, f: true, _: [] }],
    [[], { force: { type: "boolean", default: true } }, { force: true, _: [] }],
    [
      ["--no-force"],
      { force: { type: "boolean", negativeDescription: "force" } },
      { force: false, _: [] },
    ],
    /**
     * Positional
     */
    [
      ["subCommand"],
      { command: { type: "positional" } },
      { _: ["subCommand"], command: "subCommand" },
    ],
    [
      [],
      { command: { type: "positional", default: "subCommand" } },
      { _: [], command: "subCommand" },
    ],
    [[], { command: { type: "positional", required: false } }, { _: [] }],
    /**
     * Enum
     */
    [
      ["--value", "one"],
      { value: { type: "enum", options: ["one", "two"] } },
      { value: "one", _: [] },
    ],
    [
      ["--foo-bar", "one"],
      { fooBar: { type: "enum", options: ["one", "two"], default: "two" } },
      { fooBar: "one", "foo-bar": "one", _: [] },
    ],
  ] as [string[], ArgsDef, any][])(
    "should parsed correctly %o (%o)",
    (rawArgs, definition, result) => {
      const parsed = parseArgs(rawArgs, definition);

      expect(parsed).toEqual(result);
    },
  );

  it.each<[string[], ArgsDef, string]>([
    [[], { name: { type: "string", required: true } }, "Missing required argument: --name"],
    [
      [],
      {
        name: { type: "positional" },
      },
      "Missing required positional argument: NAME",
    ],
    [
      ["--value", "three"],
      { value: { type: "enum", options: ["one", "two"] } },
      "Invalid value for argument: --value (three). Expected one of: one, two.",
    ],
  ])("should throw error with %o (%o)", (rawArgs, definition, result) => {
    // TODO: should check for exact match
    // https://github.com/vitest-dev/vitest/discussions/6048
    expect(() => {
      parseArgs(rawArgs, definition);
    }).toThrowError(result);
  });

  it("should resolve camelCase argument", () => {
    const definition: ArgsDef = {
      "user-name": { type: "string" },
    };
    const rawArgs = ["--userName", "Jane"];

    const parsed = parseArgs(rawArgs, definition);

    expect(parsed["user-name"]).toBe("Jane");
    expect(parsed._).toEqual([]);
  });

  it("should resolve kebab-case argument", () => {
    const definition: ArgsDef = {
      userName: { type: "string" },
    };
    const rawArgs = ["--user-name", "Jane"];

    const parsed = parseArgs(rawArgs, definition);

    expect(parsed.userName).toBe("Jane");
    expect(parsed._).toEqual([]);
  });

  it("should coerce --flag=true to boolean true for boolean args", () => {
    const parsed = parseArgs(["--force=true"], { force: { type: "boolean" } });
    expect(parsed.force).toBe(true);
    expect(typeof parsed.force).toBe("boolean");
  });

  it("should coerce --flag=false to boolean false for boolean args", () => {
    const parsed = parseArgs(["--force=false"], { force: { type: "boolean" } });
    expect(parsed.force).toBe(false);
    expect(typeof parsed.force).toBe("boolean");
  });

  it("should coerce --flag=false to false even with default true", () => {
    const parsed = parseArgs(["--install=false"], {
      install: { type: "boolean", default: true },
    });
    expect(parsed.install).toBe(false);
    expect(typeof parsed.install).toBe("boolean");
  });

  it("should return empty string for string arg without value", () => {
    const parsed = parseArgs(["--nightly"], { nightly: { type: "string" } });
    expect(parsed.nightly).toBe("");
    expect(typeof parsed.nightly).toBe("string");
  });

  it("should keep explicit canonical option equal to default when alias precedes it (#305)", () => {
    const def: ArgsDef = {
      mode: { type: "string", alias: "m", default: "safe" },
    };

    expect(parseArgs(["--m", "fast", "--mode", "safe"], def).mode).toBe("safe");
    expect(parseArgs(["-m", "fast", "--mode", "safe"], def).mode).toBe("safe");
    expect(parseArgs(["--m", "fast", "--mode", "safe", "-m", "safe"], def).mode).toBe("safe");
    expect(parseArgs(["--m", "fast", "-m", "safe"], def).mode).toBe("safe");
    expect(parseArgs(["--mode", "safe", "--m", "fast"], def).mode).toBe("fast");
    expect(parseArgs(["--m", "fast", "--mode", "slow"], def).mode).toBe("slow");
    expect(parseArgs(["--mode", "safe"], def).mode).toBe("safe");
    expect(parseArgs(["--m", "fast"], def).mode).toBe("fast");
  });
});
