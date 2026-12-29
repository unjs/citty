import { expect, it, describe } from "vitest";
import { renderUsage } from "../src/usage.ts";
import { defineCommand } from "../src/index.ts";
import type { ArgsDef } from "../src/types.ts";

describe("usage", () => {
  it("renders arguments", async () => {
    const command = defineCommand({
      meta: {
        name: "Commander",
        description: "A command",
      },
      args: {
        foo: {
          type: "string",
          required: true,
          description: "A foo",
        },
        bar: {
          alias: ["b"],
          type: "string",
          description: "A bar",
        },
        pos: {
          type: "positional",
          name: "pos",
          description: "A pos",
        },
        enum: {
          type: "enum",
          name: "enum",
          options: ["a", "b"],
          description: "An enum",
        },
        boolean: {
          type: "boolean",
          name: "boolean",
          description: "A boolean",
        },
      },
    });

    const usage = await renderUsage(command);

    expect(usage).toMatchInlineSnapshot(`
      "A command (Commander)

      USAGE Commander [OPTIONS] --foo=<foo> <POS>

      ARGUMENTS

        POS    A pos (Required)

      OPTIONS

            --foo=<foo>    A foo (Required)
        -b, --bar=<bar>    A bar           
           --enum=<a|b>    An enum         
              --boolean    A boolean       
      "
    `);
  });

  it("renders the negative description when a boolean default is true", async () => {
    const command = defineCommand({
      meta: {
        name: "Commander",
        description: "A command",
      },
      args: {
        boolean: {
          type: "boolean",
          name: "boolean",
          default: true,
          description: "A boolean",
          negativeDescription: "A negative boolean",
        },
      },
    });

    const usage = await renderUsage(command);

    expect(usage).toMatchInlineSnapshot(`
      "A command (Commander)

      USAGE Commander [OPTIONS] 

      OPTIONS

           --boolean    A boolean (Default: true)
        --no-boolean    A negative boolean       
      "
    `);
  });

  it('renders arguments hints when "valueHint" is provided', async () => {
    const command = defineCommand({
      meta: {
        name: "Commander",
        description: "A command",
      },
      args: {
        foo: {
          type: "string",
          description: "A foo",
          valueHint: "FOO",
        },
      },
    });

    const usage = await renderUsage(command);

    expect(usage).toMatchInlineSnapshot(`
      "A command (Commander)

      USAGE Commander [OPTIONS] 

      OPTIONS

        --foo=<FOO>    A foo
      "
    `);
  });

  it("renders the default value when provided", async () => {
    const command = defineCommand({
      meta: {
        name: "Commander",
        description: "A command",
      },
      args: {
        foo: {
          type: "string",
          description: "A foo",
          default: "bar",
        },
      },
    });

    const usage = await renderUsage(command);

    expect(usage).toMatchInlineSnapshot(`
      "A command (Commander)

      USAGE Commander [OPTIONS] 

      OPTIONS

        --foo=<foo>    A foo (Default: bar)
      "
    `);
  });

  it("renders subcommands", async () => {
    const command = defineCommand({
      meta: {
        name: "Commander",
        description: "A command",
      },
      subCommands: {
        sub: defineCommand({
          meta: {
            name: "Subcommander",
            description: "A subcommand",
          },
        }),
      },
    });

    const usage = await renderUsage(command);

    expect(usage).toMatchInlineSnapshot(`
      "A command (Commander)

      USAGE Commander sub

      COMMANDS

        sub    A subcommand

      Use Commander <command> --help for more information about a command."
    `);
  });

  it("renders both arguments and subcommands", async () => {
    const command = defineCommand({
      meta: {
        name: "Commander",
        description: "A command",
      },
      args: {
        foo: {
          required: true,
          description: "A foo",
        },
      },
      subCommands: {
        sub: defineCommand({
          meta: {
            name: "Subcommander",
            description: "A subcommand",
          },
        }),
      },
    });

    const usage = await renderUsage(command);

    expect(usage).toMatchInlineSnapshot(`
      "A command (Commander)

      USAGE Commander [OPTIONS] --foo sub

      OPTIONS

        --foo    A foo (Required)

      COMMANDS

        sub    A subcommand

      Use Commander <command> --help for more information about a command."
    `);
  });

  it("does not render hidden subcommands", async () => {
    const command = defineCommand({
      meta: {
        name: "Commander",
        description: "A command",
      },
      subCommands: {
        sub: defineCommand({
          meta: {
            name: "Subcommander",
            description: "A subcommand",
            hidden: true,
          },
        }),
        start: defineCommand({
          meta: {
            name: "Start",
            description: "A start",
          },
        }),
      },
    });

    const usage = await renderUsage(command);

    expect(usage).toMatchInlineSnapshot(`
      "A command (Commander)

      USAGE Commander start

      COMMANDS

        start    A start

      Use Commander <command> --help for more information about a command."
    `);
  });

  it("uses parents meta to explain how to run sub commands", async () => {
    const childCommand = defineCommand({
      meta: {
        name: "child-command",
        description: "A child command",
      },
      args: {
        foo: {
          type: "string",
          description: "A foo",
        },
      },
      subCommands: {
        "sub-command": defineCommand({}),
      },
    });

    const parentCommand = defineCommand({
      meta: {
        name: "parent-command",
      },
      subCommands: {
        sub: childCommand,
      },
    });

    const usage = await renderUsage(childCommand, parentCommand as any);

    expect(usage).toMatchInlineSnapshot(`
      "A child command (parent-command child-command)

      USAGE parent-command child-command [OPTIONS] sub-command

      OPTIONS

        --foo=<foo>    A foo

      COMMANDS

        sub-command    

      Use parent-command child-command <command> --help for more information about a command."
    `);
  });

  describe("showBuiltinFlags", () => {
    it("omits built-in flags by default", async () => {
      const command = defineCommand({
        meta: {
          name: "my-cli",
          description: "A CLI",
          version: "1.0.0",
        },
      });

      const usage = await renderUsage(command);

      expect(usage).not.toContain("--help");
      expect(usage).not.toContain("--version");
    });

    it("renders help and version flags for a versioned root command", async () => {
      const command = defineCommand({
        meta: {
          name: "my-cli",
          description: "A CLI",
          version: "1.0.0",
        },
      });

      const usage = await renderUsage(command, undefined, { showBuiltinFlags: true });

      expect(usage).toContain("USAGE my-cli [OPTIONS]");
      expect(usage).toContain("OPTIONS");
      expect(usage).toContain("-h, --help");
      expect(usage).toContain("Show help");
      expect(usage).toContain("-v, --version");
      expect(usage).toContain("Show version");
    });

    it("omits version flag when root command has no version", async () => {
      const command = defineCommand({
        meta: {
          name: "my-cli",
          description: "A CLI",
        },
      });

      const usage = await renderUsage(command, undefined, { showBuiltinFlags: true });

      expect(usage).toContain("-h, --help");
      expect(usage).not.toContain("--version");
    });

    it("omits version flag on subcommands even when parent has a version", async () => {
      const subCommand = defineCommand({
        meta: {
          name: "build",
          description: "Build project",
        },
      });
      const rootCommand = defineCommand({
        meta: {
          name: "my-cli",
          version: "1.0.0",
        },
        subCommands: {
          build: subCommand,
        },
      });

      const usage = await renderUsage(subCommand, rootCommand as any, { showBuiltinFlags: true });

      expect(usage).toContain("-h, --help");
      expect(usage).not.toContain("--version");
    });

    it("respects root command flag conflicts", async () => {
      const verboseCommand = defineCommand({
        meta: {
          name: "my-cli",
          description: "A CLI",
          version: "1.0.0",
        },
        args: {
          verbose: {
            type: "boolean",
            alias: "v",
            description: "Verbose output",
          },
        },
      });

      const verboseUsage = await renderUsage(verboseCommand, undefined, {
        showBuiltinFlags: true,
      });

      expect(verboseUsage).toContain("-h, --help");
      expect(verboseUsage).toContain("--version");
      expect(verboseUsage).not.toContain("-v, --version");

      const customFlagsCommand = defineCommand({
        meta: {
          name: "my-cli",
          description: "A CLI",
          version: "1.0.0",
        },
        args: {
          help: {
            type: "boolean",
            alias: "h",
            description: "Custom help",
          },
          version: {
            type: "boolean",
            alias: "v",
            description: "Custom version",
          },
        },
      });

      const customUsage = await renderUsage(customFlagsCommand, undefined, {
        showBuiltinFlags: true,
      });

      expect(customUsage).not.toContain("Show help");
      expect(customUsage).not.toContain("Show version");
    });

    it("respects subcommand flag conflicts", async () => {
      const subCommand = defineCommand({
        meta: {
          name: "serve",
          description: "Start server",
        },
        args: {
          host: {
            type: "string",
            alias: "h",
            description: "Host to bind",
          },
        },
      });
      const rootCommand = defineCommand({
        meta: {
          name: "my-cli",
          version: "1.0.0",
        },
        subCommands: {
          serve: subCommand,
        },
      });

      const usage = await renderUsage(subCommand, rootCommand as any, { showBuiltinFlags: true });

      expect(usage).not.toContain("-h, --help");
      expect(usage).toContain("--help");
      expect(usage).toContain("Show help");
      expect(usage).not.toContain("--version");
    });

    it("resolves function-form cmd.args only once for conflict detection", async () => {
      let calls = 0;
      const command = defineCommand({
        meta: {
          name: "my-cli",
          description: "A CLI",
        },
        args: (): ArgsDef => {
          calls += 1;
          if (calls === 1) {
            return {
              help: {
                type: "boolean",
                description: "Custom help",
              },
            };
          }
          return {};
        },
      });

      const usage = await renderUsage(command, undefined, { showBuiltinFlags: true });

      expect(calls).toBe(1);
      expect(usage.match(/--help/g)?.length).toBe(1);
      expect(usage).toContain("Custom help");
      expect(usage).not.toContain("Show help");
    });
  });
});
