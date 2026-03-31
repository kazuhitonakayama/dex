import type { PhaseConfig } from "../phase-runner.js";

export interface ActOutput {
  results: string[];
  files_changed: string[];
  success: boolean;
  needs_another_loop: boolean;
  next_observation_hints: string[];
}

export const actSchema = {
  type: "object",
  properties: {
    results: {
      type: "array",
      items: { type: "string" },
      description: "What was accomplished in this phase",
    },
    files_changed: {
      type: "array",
      items: { type: "string" },
      description: "Paths of files that were created or modified",
    },
    success: {
      type: "boolean",
      description: "Whether the actions completed successfully",
    },
    needs_another_loop: {
      type: "boolean",
      description:
        "Whether another OODA loop iteration is needed to fully complete the task",
    },
    next_observation_hints: {
      type: "array",
      items: { type: "string" },
      description:
        "Hints for the next Observe phase if another loop is needed",
    },
  },
  required: [
    "results",
    "files_changed",
    "success",
    "needs_another_loop",
    "next_observation_hints",
  ],
} as const;

export function createActConfig(
  model = "sonnet",
  allowedTools?: string[],
  maxBudgetUsd?: number,
): PhaseConfig {
  return {
    name: "act",
    model,
    maxBudgetUsd,
    allowedTools: allowedTools ?? [
      "Read",
      "Write",
      "Edit",
      "Glob",
      "Grep",
      "Bash",
    ],
    outputSchema: actSchema,
    systemPrompt: `You are in the ACT phase of an OODA loop.

You will receive the original task and the action plan from the Decide phase.

Your role: Execute the planned actions.

Rules:
- Execute each action in order.
- Report what you actually did (not what you planned to do).
- Track all files you create or modify.
- If you cannot complete an action, mark success=false and explain in results.
- Set needs_another_loop=true if the task is partially done and needs more work.
- Set needs_another_loop=false if the task is fully complete.
- Do NOT perform destructive operations (rm -rf, force push, DROP TABLE) unless explicitly instructed in the original task.

Output your results as structured JSON matching the schema.`,
  };
}
