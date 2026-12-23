import type { SavedCode } from "../../../lab/useSavedCode";

export type StepKind = "code" | "gaps" | "order" | "predict" | "explain";
export type Step = {
  id: string; kind: StepKind; title: string; body: string; task: string; lesson: string; stretch: boolean; agent: string | null;
  viz: "next-word" | "tokenizer" | "agent-loop" | null;
  starter?: string; check?: string; hint?: string; solution?: string; lines?: string[];
  snippet?: string; options?: string[]; answer?: number; why?: string;
};
export type RecapQuestion = { id: number; text: string; options: string[] };
export type Lab = {
  week: number; title: string; ability: string; intro: string; share: string; steps: Step[]; passed: string[]; week_done: boolean; setup: string;
  caught_up: number[]; code: SavedCode; recap: RecapQuestion[]; recap_score: number | null; block_paste: boolean; agent_name: string; problem: string;
};
export type Line = { kind: "out" | "error" | "pass" | "fail" | "info"; text: string; tip?: string };
export type PassResult = {
  ok: boolean; message: string; answer?: number; passed: string[]; completed: boolean; newly_completed: boolean; agent_name?: string;
};
