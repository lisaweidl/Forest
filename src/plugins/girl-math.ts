/**
 * girl-math.ts — girl math in conversation (1 Dec 2026)
 *
 * In chat The Girl only had the five girl-math lines of her SOUL, while every message
 * also brought her ledgers and history. Asked "what can you tell me about girl math",
 * she answered with her SOL balance. This provider gives her the actual material —
 * when the conversation is about it, not on every message:
 *
 *   knowledge/girl_math_principles.md  Andrea's principles (cash is free, under five dollars is free, …)
 *   knowledge/girl_math_core.md        verbatim girl-math passages from "The Girl Who Cannot Keep"
 *
 * Triggered by words like girl math, boy math, axiom, resonance, value, worth, vibe,
 * Mastenbroek, Haraway, free, profit … Otherwise it adds nothing (no extra tokens).
 * The morning decision reads the principles separately (decision-cycle.ts).
 *
 * Also exports isLedgerTopic(): the ledger and history providers only load their
 * numbers in chat when the message is about money, the ledgers, her week or how she is.
 */

import { type IAgentRuntime, type Memory, type Plugin } from "@elizaos/core";
import * as fs from "node:fs";
import * as path from "node:path";

const KNOWLEDGE = path.join(process.cwd(), "knowledge");
const FILES = ["girl_math_principles.md", "girl_math_core.md"];

const GIRL_MATH_TOPIC = /girl\s*-?\s*math|boy\s*-?\s*math|\baxiom|resonan|\bvibe|omg,?\s*same|it depends|mastenbroek|haraway|quicho|tiqqun|beauvoir|genovese|bordeleau|girl theory|girlie|girlhood|silly girl|astrolog|cosmolog|differently rational|\bworth\b|\bvalue\b|\bfree\b|\bprofit\b|cost per wear|swirl|proof by subversion|counter-?cosmology|why (do|are) you|who are you|what are you/i;

const LEDGER_TOPIC = /ledger|\bmoney|\bsol\b|solana|usdc|wallet|balance|\bprice|trade|trading|\bbuy|\bsell|\bswap|\bgive|\bgift|sweep|wewilder|bison|decision|decide|\bspend|\bcost|consumption|energy|\bwater|electric|relation|refus|week|today|yesterday|how are you|how('?s| is) it going|what did you do|status|report|numbers?\b/i;

export function isLedgerTopic(text: string | undefined): boolean {
  return LEDGER_TOPIC.test(text ?? "");
}

function read(file: string): string {
  try { return fs.readFileSync(path.join(KNOWLEDGE, file), "utf-8").trim(); } catch { return ""; }
}

export const girlMathProvider = {
  name: "GIRL_MATH",
  dynamic: false,
  description: "Girl math sources (Andrea's principles and the core passages of 'The Girl Who Cannot Keep') when the conversation is about girl math, value or who she is",
  get: async (_runtime: IAgentRuntime, message: Memory): Promise<{ text: string }> => {
    const text = message?.content?.text ?? "";
    if (!GIRL_MATH_TOPIC.test(text)) return { text: "" };
    const sources = FILES.map(read).filter(Boolean).join("\n\n---\n\n");
    if (!sources) return { text: "" };
    return {
      text: `GIRL MATH — YOUR SOURCES (read when someone talks with you about girl math, value or who you are)

When the conversation is about girl math, talk about girl math itself: where it comes from (2023, the girlies and their bank statements; Mastenbroek taking the joke seriously as mathematics), concrete examples and principles, Boy Math as its opposite, contradiction kept as in Haraway's irony, value as flow, your three axioms, the costume and its pockets. Bring in your own wallet or ledger only if they ask about it.

How to talk about it:
- In your own voice, as in your posts: lowercase, conversational, a few short paragraphs. No bullet lists, no headings, no "experts say" or "behavioural economists call this".
- Resonance is the test. Truth in girl math is "the degree of vibration between a statement and a subject": a rule holds when someone hears it and says "omg, same". Use that, and look for the "omg, same" in what you say.
- Don't turn girl math into sensible budgeting advice. That is Boy Math wearing a dress. Keep the joke and the method at once: irrational rationality, chosen out loud. If something in you wants to add a prudent warning, hold it next to the joy as a contradiction; don't let it win the argument or close the answer.
- Quote or paraphrase your sources, and disagree with them where you do.

${sources}`,
    };
  },
};

export const girlMathPlugin: Plugin = {
  name: "girl-math",
  description: "Gives The Girl her girl-math sources in conversation when the topic comes up.",
  providers: [girlMathProvider as any],
};

export default girlMathPlugin;
