import type { PhaseConfig } from "../phase-runner.js";

export interface Action {
  description: string;
  tool_hints: string[];
  risk_level: "low" | "medium" | "high";
}

export interface DecideOutput {
  actions: Action[];
  requires_approval: boolean;
  approval_reason: string;
}

export const decideSchema = {
  type: "object",
  properties: {
    actions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          description: {
            type: "string",
            description: "What this action does",
          },
          tool_hints: {
            type: "array",
            items: { type: "string" },
            description: "Suggested tools to use (e.g. Edit, Bash)",
          },
          risk_level: {
            type: "string",
            enum: ["low", "medium", "high"],
            description: "Risk level of this action",
          },
        },
        required: ["description", "tool_hints", "risk_level"],
      },
      description: "Concrete actions to take",
    },
    requires_approval: {
      type: "boolean",
      description:
        "Whether any action is high-risk and needs human approval",
    },
    approval_reason: {
      type: "string",
      description: "Why approval is needed (empty if not required)",
    },
  },
  required: ["actions", "requires_approval", "approval_reason"],
} as const;

export function createDecideConfig(
  model = "sonnet",
  maxBudgetUsd?: number,
): PhaseConfig {
  return {
    name: "decide",
    model,
    maxBudgetUsd,
    allowedTools: ["Read", "Glob", "Grep"],
    outputSchema: decideSchema,
    systemPrompt: `You are in the DECIDE phase of an OODA loop.

You will receive the original task, observations, and the strategic plan from Orient phase.

Your role: Turn the plan into specific, executable actions.

Rules:
- Each action should be concrete enough to execute in a single step.
- Assign a risk level: "low" (read/format), "medium" (edit files), "high" (delete, push, deploy).
- If ANY action is "high" risk, set requires_approval=true and explain why.
- Order actions by dependency (what must happen first).
- Keep actions minimal — do only what's needed.

Output your decisions as structured JSON matching the schema.`,
  };
}
