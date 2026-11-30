import { LINES_A } from "@/data/official-bot-lines-a";
import { LINES_B } from "@/data/official-bot-lines-b";
import { LINES_C } from "@/data/official-bot-lines-c";
import { LINES_D } from "@/data/official-bot-lines-d";
import { LINES_E } from "@/data/official-bot-lines-e";

export interface ScriptedLine {
  roomId: string;
  body: string;
}

export interface BotScript {
  posts: readonly ScriptedLine[];
  replies: readonly ScriptedLine[];
}

export const BOT_LINES: Record<string, BotScript> = {
  ...LINES_A,
  ...LINES_B,
  ...LINES_C,
  ...LINES_D,
  ...LINES_E,
};
