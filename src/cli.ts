import { Command } from "commander";
import { executeOODALoop, type OODAConfig } from "./core/ooda-loop.js";

const program = new Command();

program
  .name("dex")
  .description(
    "dex — Your autonomous right hand. An OODA loop agent powered by Claude Code.",
  )
  .version("0.1.0");

program
  .command("run")
  .description("Execute an OODA loop on a task immediately")
  .argument("<input...>", "Task description, URL, or file path")
  .option(
    "--max-loops <number>",
    "Maximum number of OODA loop iterations",
    "10",
  )
  .option(
    "--observe-model <model>",
    "Model for Observe phase",
    "sonnet",
  )
  .option(
    "--orient-model <model>",
    "Model for Orient phase",
    "opus",
  )
  .option(
    "--decide-model <model>",
    "Model for Decide phase",
    "sonnet",
  )
  .option(
    "--act-model <model>",
    "Model for Act phase",
    "sonnet",
  )
  .option(
    "--budget <usd>",
    "Max budget per phase in USD",
  )
  .option(
    "--claude-path <path>",
    "Path to claude CLI",
    "claude",
  )
  .action(async (inputParts: string[], options) => {
    const input = inputParts.join(" ");

    console.log("🤖 dex — OODA Loop Agent");
    console.log(`📋 Task: ${input}`);
    console.log(`🔄 Max loops: ${options.maxLoops}`);
    console.log("");

    const config: Partial<OODAConfig> = {
      maxLoops: parseInt(options.maxLoops, 10),
      models: {
        observe: options.observeModel,
        orient: options.orientModel,
        decide: options.decideModel,
        act: options.actModel,
      },
      claudePath: options.claudePath,
      maxBudgetPerPhaseUsd: options.budget
        ? parseFloat(options.budget)
        : undefined,
    };

    try {
      const result = await executeOODALoop(input, config);

      console.log("\n" + "=".repeat(60));
      console.log("📊 OODA Loop Complete");
      console.log("=".repeat(60));
      console.log(`Status: ${result.finalStatus}`);
      console.log(`Loops:  ${result.totalLoops}`);
      console.log(
        `Time:   ${(result.totalDurationMs / 1000).toFixed(1)}s`,
      );
      console.log("");
      console.log("Summary:");
      console.log(result.summary);

      if (result.finalStatus === "error" || result.finalStatus === "blocked") {
        process.exit(1);
      }
    } catch (error) {
      console.error(
        "\n❌ Error:",
        error instanceof Error ? error.message : error,
      );
      process.exit(1);
    }
  });

program
  .command("version")
  .description("Show version")
  .action(() => {
    console.log("dex v0.1.0");
  });

program.parse();
