import type { PhaseConfig } from "../phase-runner.js";

export interface OrientOutput {
  analysis: string;
  plan: string[];
  risks: string[];
  should_continue: boolean;
  completion_status: "not_started" | "in_progress" | "done" | "blocked";
}

export const orientSchema = {
  type: "object",
  properties: {
    analysis: {
      type: "string",
      description: "Analysis of the situation based on observations",
    },
    plan: {
      type: "array",
      items: { type: "string" },
      description: "High-level steps to accomplish the task",
    },
    risks: {
      type: "array",
      items: { type: "string" },
      description: "Potential risks or issues to watch for",
    },
    should_continue: {
      type: "boolean",
      description:
        "Whether to continue with Decide+Act phases. False if task is already done or blocked.",
    },
    completion_status: {
      type: "string",
      enum: ["not_started", "in_progress", "done", "blocked"],
      description: "Current status of the task",
    },
  },
  required: [
    "analysis",
    "plan",
    "risks",
    "should_continue",
    "completion_status",
  ],
} as const;

export function createOrientConfig(
  model = "opus",
  maxBudgetUsd?: number,
): PhaseConfig {
  return {
    name: "orient",
    model,
    maxBudgetUsd,
    allowedTools: [],
    outputSchema: orientSchema,
    systemPrompt: `You are in the ORIENT phase of an OODA loop.

You will receive the original task AND observations from the Observe phase.

Your role: Analyze the situation. Synthesize observations into understanding. Create a strategic plan.

Rules:
- Think critically about what the observations mean.
- Create a concrete, actionable plan with clear steps.
- Identify risks that could derail execution.
- Judge whether the task is already complete, blocked, or needs action.
- Set should_continue=false and completion_status="done" if the task is already accomplished.
- Set should_continue=false and completion_status="blocked" if you cannot proceed without human input.
- Otherwise set should_continue=true.

Output your analysis as structured JSON matching the schema.`,
  };
}
