import { execa } from "execa";

export interface PhaseConfig {
  name: string;
  systemPrompt: string;
  model: string;
  allowedTools: string[];
  outputSchema: Record<string, unknown>;
  maxBudgetUsd?: number;
  permissionMode?: string;
}

export interface PhaseResult<T = unknown> {
  phase: string;
  output: T;
  rawOutput: string;
  durationMs: number;
  sessionId?: string;
}

export async function runPhase<T>(
  config: PhaseConfig,
  input: string,
  claudePath = "claude",
): Promise<PhaseResult<T>> {
  const args: string[] = [
    "-p",
    "--output-format",
    "json",
    "--model",
    config.model,
    "--permission-mode",
    config.permissionMode ?? "auto",
  ];

  if (config.allowedTools.length > 0) {
    args.push("--allowedTools", config.allowedTools.join(","));
  }

  if (config.outputSchema) {
    args.push("--json-schema", JSON.stringify(config.outputSchema));
  }

  if (config.maxBudgetUsd) {
    args.push("--max-budget-usd", String(config.maxBudgetUsd));
  }

  args.push(
    "--append-system-prompt",
    config.systemPrompt,
    input,
  );

  const start = Date.now();

  const result = await execa(claudePath, args, {
    timeout: 600_000, // 10 minutes per phase
    reject: false,
  });

  const durationMs = Date.now() - start;

  if (result.exitCode !== 0 && !result.stdout) {
    throw new PhaseError(
      config.name,
      `claude exited with code ${result.exitCode}: ${result.stderr}`,
    );
  }

  const rawOutput = result.stdout;

  let parsed: { result?: string; structured_output?: T; session_id?: string };
  try {
    parsed = JSON.parse(rawOutput);
  } catch {
    throw new PhaseError(
      config.name,
      `Failed to parse claude JSON output: ${rawOutput.slice(0, 500)}`,
    );
  }

  // claude --output-format json returns { result, structured_output, session_id }
  const output =
    parsed.structured_output ??
    (tryParseJson(parsed.result ?? "") as T) ??
    (parsed.result as T);

  return {
    phase: config.name,
    output,
    rawOutput,
    durationMs,
    sessionId: parsed.session_id,
  };
}

function tryParseJson(str: string): unknown | null {
  try {
    return JSON.parse(str);
  } catch {
    return null;
  }
}

export class PhaseError extends Error {
  constructor(
    public readonly phase: string,
    message: string,
  ) {
    super(`[${phase}] ${message}`);
    this.name = "PhaseError";
  }
}
