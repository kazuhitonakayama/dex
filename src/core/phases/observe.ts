import type { PhaseConfig } from "../phase-runner.js";

export interface ObserveOutput {
  summary: string;
  context: string[];
  constraints: string[];
  unknowns: string[];
}

export const observeSchema = {
  type: "object",
  properties: {
    summary: {
      type: "string",
      description: "Brief summary of what was observed about the task",
    },
    context: {
      type: "array",
      items: { type: "string" },
      description: "Key contextual information gathered",
    },
    constraints: {
      type: "array",
      items: { type: "string" },
      description: "Constraints or limitations discovered",
    },
    unknowns: {
      type: "array",
      items: { type: "string" },
      description: "Things that remain unknown or need clarification",
    },
  },
  required: ["summary", "context", "constraints", "unknowns"],
} as const;

export function createObserveConfig(
  model = "sonnet",
  maxBudgetUsd?: number,
): PhaseConfig {
  return {
    name: "observe",
    model,
    maxBudgetUsd,
    allowedTools: [
      "Read",
      "Glob",
      "Grep",
      "WebFetch",
      "WebSearch",
      "Bash(git log *)",
      "Bash(git diff *)",
      "Bash(git status *)",
      "Bash(ls *)",
      "Bash(cat *)",
      "Bash(head *)",
      "Bash(wc *)",
    ],
    outputSchema: observeSchema,
    systemPrompt: `You are in the OBSERVE phase of an OODA loop.

Your role: Gather information about the task. Read files, search code, fetch URLs, inspect git history — collect everything relevant.

Rules:
- Do NOT make any changes. This is read-only.
- Be thorough but focused. Gather what matters for understanding the task.
- If the input is a URL, fetch and analyze its content.
- If the input references code, read the relevant files.
- Identify constraints, dependencies, and unknowns.

Output your findings as structured JSON matching the schema.`,
  };
}
