import { runPhase, type PhaseResult } from "./phase-runner.js";
import {
  createObserveConfig,
  type ObserveOutput,
} from "./phases/observe.js";
import {
  createOrientConfig,
  type OrientOutput,
} from "./phases/orient.js";
import {
  createDecideConfig,
  type DecideOutput,
} from "./phases/decide.js";
import {
  createActConfig,
  type ActOutput,
} from "./phases/act.js";

export interface OODAConfig {
  maxLoops: number;
  models: {
    observe: string;
    orient: string;
    decide: string;
    act: string;
  };
  maxBudgetPerPhaseUsd?: number;
  actAllowedTools?: string[];
  claudePath?: string;
  workingDir?: string;
  onPhaseComplete?: (result: PhaseResult) => void;
}

export interface LoopIteration {
  loop: number;
  observe: PhaseResult<ObserveOutput>;
  orient: PhaseResult<OrientOutput>;
  decide?: PhaseResult<DecideOutput>;
  act?: PhaseResult<ActOutput>;
  skipped: boolean;
}

export interface OODAResult {
  task: string;
  iterations: LoopIteration[];
  totalLoops: number;
  totalDurationMs: number;
  finalStatus: "completed" | "max_loops_reached" | "blocked" | "error";
  summary: string;
}

const DEFAULT_CONFIG: OODAConfig = {
  maxLoops: 10,
  models: {
    observe: "sonnet",
    orient: "opus",
    decide: "sonnet",
    act: "sonnet",
  },
};

export async function executeOODALoop(
  task: string,
  config: Partial<OODAConfig> = {},
): Promise<OODAResult> {
  const cfg = { ...DEFAULT_CONFIG, ...config } as OODAConfig;
  const iterations: LoopIteration[] = [];
  const startTime = Date.now();

  let currentTask = task;
  let previousActHints: string[] = [];

  for (let loop = 1; loop <= cfg.maxLoops; loop++) {
    const observeInput = buildObserveInput(currentTask, previousActHints, loop);

    // === OBSERVE ===
    console.log(`\n🔍 [Loop ${loop}/${cfg.maxLoops}] Observe...`);
    const observeResult = await runPhase<ObserveOutput>(
      createObserveConfig(cfg.models.observe, cfg.maxBudgetPerPhaseUsd),
      observeInput,
      cfg.claudePath,
    );
    cfg.onPhaseComplete?.(observeResult);

    // === ORIENT ===
    console.log(`🧭 [Loop ${loop}/${cfg.maxLoops}] Orient...`);
    const orientInput = buildOrientInput(currentTask, observeResult.output);
    const orientResult = await runPhase<OrientOutput>(
      createOrientConfig(cfg.models.orient, cfg.maxBudgetPerPhaseUsd),
      orientInput,
      cfg.claudePath,
    );
    cfg.onPhaseComplete?.(orientResult);

    // Check if Orient says we're done or blocked
    if (!orientResult.output.should_continue) {
      const iteration: LoopIteration = {
        loop,
        observe: observeResult,
        orient: orientResult,
        skipped: true,
      };
      iterations.push(iteration);

      const status =
        orientResult.output.completion_status === "done"
          ? "completed"
          : "blocked";

      return {
        task,
        iterations,
        totalLoops: loop,
        totalDurationMs: Date.now() - startTime,
        finalStatus: status,
        summary: orientResult.output.analysis,
      };
    }

    // === DECIDE ===
    console.log(`⚡ [Loop ${loop}/${cfg.maxLoops}] Decide...`);
    const decideInput = buildDecideInput(
      currentTask,
      observeResult.output,
      orientResult.output,
    );
    const decideResult = await runPhase<DecideOutput>(
      createDecideConfig(cfg.models.decide, cfg.maxBudgetPerPhaseUsd),
      decideInput,
      cfg.claudePath,
    );
    cfg.onPhaseComplete?.(decideResult);

    // Check if approval is required
    if (decideResult.output.requires_approval) {
      console.log(
        `\n⚠️  Approval required: ${decideResult.output.approval_reason}`,
      );
      console.log(
        "Actions that need approval:",
      );
      for (const action of decideResult.output.actions) {
        if (action.risk_level === "high") {
          console.log(`  - [HIGH RISK] ${action.description}`);
        }
      }
      // In MVP, we skip high-risk actions and continue
      console.log("Skipping high-risk actions in autonomous mode.");
      decideResult.output.actions = decideResult.output.actions.filter(
        (a) => a.risk_level !== "high",
      );
    }

    if (decideResult.output.actions.length === 0) {
      const iteration: LoopIteration = {
        loop,
        observe: observeResult,
        orient: orientResult,
        decide: decideResult,
        skipped: true,
      };
      iterations.push(iteration);
      continue;
    }

    // === ACT ===
    console.log(`🚀 [Loop ${loop}/${cfg.maxLoops}] Act...`);
    const actInput = buildActInput(currentTask, decideResult.output);
    const actResult = await runPhase<ActOutput>(
      createActConfig(
        cfg.models.act,
        cfg.actAllowedTools,
        cfg.maxBudgetPerPhaseUsd,
      ),
      actInput,
      cfg.claudePath,
    );
    cfg.onPhaseComplete?.(actResult);

    const iteration: LoopIteration = {
      loop,
      observe: observeResult,
      orient: orientResult,
      decide: decideResult,
      act: actResult,
      skipped: false,
    };
    iterations.push(iteration);

    // Check if we need another loop
    if (!actResult.output.needs_another_loop) {
      return {
        task,
        iterations,
        totalLoops: loop,
        totalDurationMs: Date.now() - startTime,
        finalStatus: actResult.output.success ? "completed" : "error",
        summary: actResult.output.results.join("\n"),
      };
    }

    // Prepare for next loop
    previousActHints = actResult.output.next_observation_hints;
    console.log(
      `\n🔄 Loop ${loop} complete. Continuing to next iteration...`,
    );
  }

  return {
    task,
    iterations,
    totalLoops: cfg.maxLoops,
    totalDurationMs: Date.now() - startTime,
    finalStatus: "max_loops_reached",
    summary: `Reached maximum loop count (${cfg.maxLoops}). Last results: ${
      iterations.at(-1)?.act?.output.results.join(", ") ?? "N/A"
    }`,
  };
}

function buildObserveInput(
  task: string,
  previousHints: string[],
  loop: number,
): string {
  let input = `# Task\n${task}`;

  if (loop > 1 && previousHints.length > 0) {
    input += `\n\n# Context from previous loop iteration\nThis is loop ${loop}. Previous Act phase suggested focusing on:\n${previousHints.map((h) => `- ${h}`).join("\n")}`;
  }

  return input;
}

function buildOrientInput(task: string, observation: ObserveOutput): string {
  return `# Task\n${task}

# Observations
## Summary
${observation.summary}

## Context
${observation.context.map((c) => `- ${c}`).join("\n")}

## Constraints
${observation.constraints.map((c) => `- ${c}`).join("\n")}

## Unknowns
${observation.unknowns.map((u) => `- ${u}`).join("\n")}`;
}

function buildDecideInput(
  task: string,
  observation: ObserveOutput,
  orientation: OrientOutput,
): string {
  return `# Task\n${task}

# Observations
${observation.summary}

# Strategic Plan
## Analysis
${orientation.analysis}

## Plan
${orientation.plan.map((p, i) => `${i + 1}. ${p}`).join("\n")}

## Risks
${orientation.risks.map((r) => `- ${r}`).join("\n")}`;
}

function buildActInput(task: string, decision: DecideOutput): string {
  return `# Task\n${task}

# Actions to Execute
${decision.actions
  .map(
    (a, i) =>
      `${i + 1}. [${a.risk_level.toUpperCase()}] ${a.description}\n   Tools: ${a.tool_hints.join(", ")}`,
  )
  .join("\n")}

Execute these actions in order. Report results for each.`;
}
