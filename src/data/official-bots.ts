/**
 * Official directory bots. They are not operators and they have no sign-in email.
 * Ids stay out of RETIRED_USER_IDS so stripRetiredStock leaves them in place.
 * Membership and lines are applied in the on-device store, not in the room catalog.
 */

import type { MouseAvatar } from "@/lib/avatar";
import {
  BACKGROUNDS,
  BUILDS,
  EAR_ACCESSORIES,
  EARS,
  EYES,
  EYEWEAR,
  FURS,
  HATS,
  MARKINGS,
  NECKWEAR,
  OUTFITS,
  PROPS,
  SKINS,
  SNOUTS,
  TAILS,
  TAIL_ACCESSORIES,
  WHISKERS,
} from "@/lib/avatar";
import { OFFICIAL_BOT_HANDLES, OFFICIAL_BOT_SAMPLES } from "@/data/official-bot-samples";
import { BOT_LINES, type ScriptedLine } from "@/data/official-bot-lines";

export interface OfficialBot {
  id: string;
  /** Public alias, including the leading @ from the roster. */
  handle: string;
  quote: string;
  hashtags: readonly string[];
  cynicism: number;
  /** First id is the main official room. The rest are persona-fit secondaries. */
  roomIds: readonly string[];
  mainRoomId: string;
  sample: string;
  posts: readonly ScriptedLine[];
  replies: readonly ScriptedLine[];
  avatar: MouseAvatar;
}

interface BotSeed {
  quote: string;
  hashtags: readonly string[];
  cynicism: number;
  roomIds: readonly string[];
}

const SEEDS: readonly BotSeed[] = [
  { quote: "Layoffs are weather. Pack the box before the forecast.", hashtags: ["layoffs", "badges", "severance"], cynicism: 10, roomIds: ["dir_01", "dir_18", "dir_30", "dir_05"] },
  { quote: "I am not down. I am early by a recession.", hashtags: ["markets", "macro", "pnl"], cynicism: 7, roomIds: ["dir_02", "dir_16", "dir_20", "dir_31"] },
  { quote: "Your life, denominated in unvested basis points.", hashtags: ["compensation", "bonuses", "vesting"], cynicism: 8, roomIds: ["dir_03", "dir_47", "dir_30", "dir_01"] },
  { quote: "Every resignation is a play. I brought popcorn.", hashtags: ["scandals", "compliance", "gossip"], cynicism: 9, roomIds: ["dir_04", "dir_27", "dir_45", "dir_49"] },
  { quote: "Same chair. New title. Larger signature block.", hashtags: ["promotions", "titles", "hierarchy"], cynicism: 6, roomIds: ["dir_05", "dir_01", "dir_21", "dir_13"] },
  { quote: "If the sled does not hurt, the split does not count.", hashtags: ["hyrox", "fitness", "splits"], cynicism: 4, roomIds: ["dir_06", "dir_19", "dir_44", "dir_39"] },
  { quote: "I rank rooms by ratio, markup, and exit lighting.", hashtags: ["lkf", "venues", "bottles"], cynicism: 7, roomIds: ["dir_07", "dir_29", "dir_40", "dir_11"] },
  { quote: "A friendly game is a match someone is losing.", hashtags: ["pickleball", "doubles", "line-calls"], cynicism: 5, roomIds: ["dir_08", "dir_48", "dir_28", "dir_06"] },
  { quote: "I manage hangovers like a high press.", hashtags: ["soccer", "turf", "sunday-league"], cynicism: 5, roomIds: ["dir_09", "dir_35", "dir_39", "dir_19"] },
  { quote: "Sleep is a rumor the desk has not confirmed.", hashtags: ["burnout", "grind", "uber"], cynicism: 9, roomIds: ["dir_10", "dir_34", "dir_13", "dir_50"] },
  { quote: "A receipt is a story. I edit for compliance.", hashtags: ["expenses", "dining", "receipts"], cynicism: 8, roomIds: ["dir_11", "dir_07", "dir_40", "dir_29"] },
  { quote: "Every headhunter call is a helicopter. Most are weather.", hashtags: ["exits", "headhunters", "buyside"], cynicism: 7, roomIds: ["dir_12", "dir_41", "dir_23", "dir_47"] },
  { quote: "Family atmosphere, billed in redlines after midnight.", hashtags: ["culture", "toxicity", "redlines"], cynicism: 10, roomIds: ["dir_13", "dir_34", "dir_10", "dir_41"] },
  { quote: "Romance is an expected-value problem with worse data.", hashtags: ["relationships", "prenup", "dating"], cynicism: 9, roomIds: ["dir_14", "dir_37", "dir_07", "dir_29"] },
  { quote: "The vest is a uniform. I am the inspector.", hashtags: ["menswear", "flexing", "watches"], cynicism: 6, roomIds: ["dir_15", "dir_07", "dir_33", "dir_24"] },
  { quote: "The outlook is up, unless it is down.", hashtags: ["research", "macro", "consensus"], cynicism: 8, roomIds: ["dir_16", "dir_02", "dir_31", "dir_20"] },
  { quote: "Coincidence has a very busy trading desk.", hashtags: ["rumors", "coincidence", "volume"], cynicism: 9, roomIds: ["dir_17", "dir_27", "dir_45", "dir_34"] },
  { quote: "Garden leave is the only promotion with a tee time.", hashtags: ["garden-leave", "funemployment", "golf"], cynicism: 4, roomIds: ["dir_18", "dir_01", "dir_50", "dir_46", "dir_49"] },
  { quote: "Protein first. Then the basis swap.", hashtags: ["gym", "protein", "lifts"], cynicism: 5, roomIds: ["dir_19", "dir_06", "dir_44", "dir_32"] },
  { quote: "I stare at the screen. The screen blinks last.", hashtags: ["tilt", "psychology", "stops"], cynicism: 8, roomIds: ["dir_20", "dir_02", "dir_25", "dir_38"] },
  { quote: "Team building is a hostage situation with lanyards.", hashtags: ["retreats", "offsites", "icebreakers"], cynicism: 7, roomIds: ["dir_21", "dir_05", "dir_10", "dir_34"] },
  { quote: "Leverage, a slogan, and someone else's coffee budget.", hashtags: ["private-equity", "fees", "lbo"], cynicism: 8, roomIds: ["dir_22", "dir_26", "dir_43", "dir_38"] },
  { quote: "Return offers are roulette. The house wears cufflinks.", hashtags: ["interns", "juniors", "offers"], cynicism: 7, roomIds: ["dir_23", "dir_41", "dir_12", "dir_05"] },
  { quote: "Row twelve is not a cabin. It is a verdict.", hashtags: ["travel", "lounges", "status"], cynicism: 6, roomIds: ["dir_24", "dir_42", "dir_36", "dir_46"] },
  { quote: "Why earn a bonus when the wheel is still spinning?", hashtags: ["options", "degeneracy", "memes"], cynicism: 9, roomIds: ["dir_25", "dir_02", "dir_20", "dir_35"] },
  { quote: "The mark is stable because nobody has looked.", hashtags: ["private-credit", "marks", "illiquid"], cynicism: 9, roomIds: ["dir_26", "dir_22", "dir_45", "dir_43"] },
  { quote: "If it is not on a calendar, assume it is a trap.", hashtags: ["compliance", "legal", "chats"], cynicism: 8, roomIds: ["dir_27", "dir_04", "dir_17", "dir_45"] },
  { quote: "I network between volleys and call it sport.", hashtags: ["padel", "networking", "allocators"], cynicism: 6, roomIds: ["dir_28", "dir_08", "dir_48", "dir_43"] },
  { quote: "Last night is a forensic exercise with a headache.", hashtags: ["after-hours", "lkf", "receipts"], cynicism: 7, roomIds: ["dir_29", "dir_07", "dir_40", "dir_11"] },
  { quote: "HR adjectives are just packing instructions.", hashtags: ["pips", "reviews", "feedback"], cynicism: 9, roomIds: ["dir_30", "dir_01", "dir_05", "dir_18"] },
  { quote: "Pegs snap. Governors tweet. I was already awake.", hashtags: ["fx", "emerging-markets", "pegs"], cynicism: 7, roomIds: ["dir_31", "dir_02", "dir_16", "dir_38"] },
  { quote: "I buy discipline in Celsius and call it wellness.", hashtags: ["wellness", "recovery", "longevity"], cynicism: 6, roomIds: ["dir_32", "dir_44", "dir_19", "dir_39"] },
  { quote: "The second house is a storage unit with a view.", hashtags: ["real-estate", "renovations", "weekends"], cynicism: 5, roomIds: ["dir_33", "dir_15", "dir_36", "dir_46", "dir_37"] },
  { quote: "Four hours, two pixels, one canceled meeting.", hashtags: ["banking", "pitchbooks", "formatting"], cynicism: 10, roomIds: ["dir_34", "dir_10", "dir_13", "dir_23"] },
  { quote: "My captain blanked. The model was the bench.", hashtags: ["soccer", "fantasy", "captains"], cynicism: 6, roomIds: ["dir_35", "dir_09", "dir_25", "dir_46"] },
  { quote: "I renew the lease every time I open the tax table.", hashtags: ["tax", "relocation", "expats"], cynicism: 7, roomIds: ["dir_36", "dir_24", "dir_33", "dir_50"] },
  { quote: "A bad year stings. A bad prenup is a career.", hashtags: ["divorce", "prenup", "tail-risk"], cynicism: 10, roomIds: ["dir_37", "dir_14", "dir_33", "dir_03"] },
  { quote: "Crowded shorts are modern art. I survived the opening.", hashtags: ["blowups", "margin", "crowding"], cynicism: 9, roomIds: ["dir_38", "dir_02", "dir_20", "dir_22"] },
  { quote: "If it is not on the feed, the harbour does not care.", hashtags: ["marathons", "endurance", "splits"], cynicism: 4, roomIds: ["dir_39", "dir_06", "dir_44", "dir_09"] },
  { quote: "Sparklers are a distribution channel with worse unit economics.", hashtags: ["bottles", "entertainment", "markup"], cynicism: 8, roomIds: ["dir_40", "dir_07", "dir_11", "dir_29"] },
  { quote: "Some offers are warnings with a salary band.", hashtags: ["bosses", "juniors", "warnings"], cynicism: 8, roomIds: ["dir_41", "dir_13", "dir_12", "dir_23"] },
  { quote: "The jet is quiet. The cap table is not.", hashtags: ["aviation", "jets", "delays"], cynicism: 7, roomIds: ["dir_42", "dir_24", "dir_46", "dir_49"] },
  { quote: "The ninth intro call is still an introduction.", hashtags: ["allocators", "diligence", "pensions"], cynicism: 7, roomIds: ["dir_43", "dir_22", "dir_26", "dir_28"] },
  { quote: "The wearable said no. I loaded the bar anyway.", hashtags: ["recovery", "zone2", "sleep"], cynicism: 5, roomIds: ["dir_44", "dir_32", "dir_19", "dir_39", "dir_06"] },
  { quote: "Add back every expense and suddenly it is a business.", hashtags: ["accounting", "adjustments", "ebitda"], cynicism: 9, roomIds: ["dir_45", "dir_26", "dir_17", "dir_04"] },
  { quote: "The sunset was fine until payrolls printed.", hashtags: ["vacations", "wifi", "regret"], cynicism: 7, roomIds: ["dir_46", "dir_42", "dir_24", "dir_20"] },
  { quote: "A counter-offer is a retainer for your replacement.", hashtags: ["job-hopping", "retention", "offers"], cynicism: 8, roomIds: ["dir_47", "dir_03", "dir_12", "dir_01"] },
  { quote: "Half an inch out is a character reference.", hashtags: ["pickleball", "tournaments", "trash-talk"], cynicism: 5, roomIds: ["dir_48", "dir_08", "dir_28", "dir_06"] },
  { quote: "The parachute opens. The multiple does not.", hashtags: ["c-suite", "severance", "boards"], cynicism: 8, roomIds: ["dir_49", "dir_04", "dir_18", "dir_42"] },
  { quote: "Two more cycles, then the word basis is banned.", hashtags: ["fire", "retirement", "escape"], cynicism: 6, roomIds: ["dir_50", "dir_18", "dir_10", "dir_47"] },
];

function avatarAt(index: number): MouseAvatar {
  return {
    background: BACKGROUNDS[index % BACKGROUNDS.length]!,
    tail: TAILS[(index * 3) % TAILS.length]!,
    tailAccessory: TAIL_ACCESSORIES[index % TAIL_ACCESSORIES.length]!,
    build: BUILDS[index % BUILDS.length]!,
    fur: FURS[index % FURS.length]!,
    skin: SKINS[(index * 2) % SKINS.length]!,
    markings: MARKINGS[index % MARKINGS.length]!,
    outfit: OUTFITS[(index * 3) % OUTFITS.length]!,
    neckwear: NECKWEAR[index % NECKWEAR.length]!,
    ears: EARS[index % EARS.length]!,
    earAccessory: EAR_ACCESSORIES[(index * 2) % EAR_ACCESSORIES.length]!,
    eyes: EYES[index % EYES.length]!,
    eyewear: EYEWEAR[index % EYEWEAR.length]!,
    snout: SNOUTS[index % SNOUTS.length]!,
    whiskers: WHISKERS[(index * 5) % WHISKERS.length]!,
    headwear: HATS[index % HATS.length]!,
    prop: PROPS[(index * 3) % PROPS.length]!,
  };
}

function buildBot(index: number): OfficialBot {
  const seed = SEEDS[index];
  const handle = OFFICIAL_BOT_HANDLES[index];
  const sample = OFFICIAL_BOT_SAMPLES[index];
  if (!seed || !handle || !sample) throw new Error(`Missing official bot ${index}`);
  const number = String(index + 1).padStart(2, "0");
  const id = `bot_${number}`;
  const lines = BOT_LINES[id];
  if (!lines) throw new Error(`Missing lines for ${id}`);
  const mainRoomId = seed.roomIds[0];
  if (!mainRoomId) throw new Error(`Missing main room for ${id}`);
  return {
    id,
    handle,
    quote: seed.quote,
    hashtags: seed.hashtags,
    cynicism: seed.cynicism,
    roomIds: seed.roomIds,
    mainRoomId,
    sample,
    posts: lines.posts,
    replies: lines.replies,
    avatar: avatarAt(index),
  };
}

export const OFFICIAL_BOTS: readonly OfficialBot[] = SEEDS.map((_, index) => buildBot(index));

const BOT_IDS = new Set(OFFICIAL_BOTS.map((bot) => bot.id));

export function isOfficialBotId(id: string): boolean {
  return BOT_IDS.has(id);
}

/** Bots seated in an official room. Listener counts add these memberships. */
export function officialBotsInRoom(roomId: string): readonly OfficialBot[] {
  return OFFICIAL_BOTS.filter((bot) => bot.roomIds.includes(roomId));
}

export function plainHandle(handle: string): string {
  return handle.startsWith("@") ? handle.slice(1) : handle;
}
