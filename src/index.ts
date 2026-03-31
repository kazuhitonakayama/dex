export { executeOODALoop } from "./core/ooda-loop.js";
export type { OODAConfig, OODAResult, LoopIteration } from "./core/ooda-loop.js";
export { runPhase, PhaseError } from "./core/phase-runner.js";
export type { PhaseConfig, PhaseResult } from "./core/phase-runner.js";
export type { ObserveOutput } from "./core/phases/observe.js";
export type { OrientOutput } from "./core/phases/orient.js";
export type { DecideOutput, Action } from "./core/phases/decide.js";
export type { ActOutput } from "./core/phases/act.js";
