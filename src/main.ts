import type { ArgsDef, CommandDef } from "./types.ts";
import { resolveSubCommand, runCommand } from "./command.ts";
import { CLIError, resolveBuiltinFlags } from "./_utils.ts";
import { showUsage as _showUsage } from "./usage.ts";

export interface RunMainOptions {
  rawArgs?: string[];
  showUsage?: typeof _showUsage;
  showBuiltinFlags?: boolean;
}

export async function runMain<T extends ArgsDef = ArgsDef>(
  cmd: CommandDef<T>,
  opts: RunMainOptions = {},
) {
  const rawArgs = opts.rawArgs || process.argv.slice(2);
  const showUsage = opts.showUsage || _showUsage;
  const invokeShowUsage = async () => {
    const [subCommand, parentCommand] = await resolveSubCommand(cmd, rawArgs);
    if (opts.showBuiltinFlags !== undefined) {
      await showUsage(subCommand, parentCommand, {
        showBuiltinFlags: opts.showBuiltinFlags,
      });
    } else {
      await showUsage(subCommand, parentCommand);
    }
  };
  try {
    const builtinFlags = await resolveBuiltinFlags(cmd);
    if (builtinFlags.help.length > 0 && rawArgs.some((arg) => builtinFlags.help.includes(arg))) {
      await invokeShowUsage();
      process.exit(0);
    } else if (rawArgs.length === 1 && builtinFlags.version.includes(rawArgs[0]!)) {
      const meta = typeof cmd.meta === "function" ? await cmd.meta() : await cmd.meta;
      if (!meta?.version) {
        throw new CLIError("No version specified", "E_NO_VERSION");
      }
      console.log(meta.version);
    } else {
      await runCommand(cmd, { rawArgs });
    }
  } catch (error: any) {
    const isCLIError = error instanceof CLIError;
    if (isCLIError) {
      await invokeShowUsage();
      console.error(error.message);
    } else {
      console.error(error, "\n");
    }
    process.exit(1);
  }
}

export function createMain<T extends ArgsDef = ArgsDef>(
  cmd: CommandDef<T>,
): (opts?: RunMainOptions) => Promise<void> {
  return (opts: RunMainOptions = {}) => runMain(cmd, opts);
}
