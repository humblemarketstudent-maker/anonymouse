/** Topic tags shared by the headline cache and the room mapper. */

export const TOPIC_TAGS = [
  "markets",
  "business",
  "careers",
  "layoffs",
  "tech",
  "crypto",
  "sports",
  "soccer",
  "fitness",
  "travel",
  "realestate",
  "nightlife",
  "lifestyle",
] as const;

export type TopicTag = (typeof TOPIC_TAGS)[number];

const KNOWN = new Set<string>(TOPIC_TAGS);

const KEYWORDS: { tag: TopicTag; test: RegExp }[] = [
  { tag: "layoffs", test: /\b(layoffs?|laid off|job cuts|redundan\w*|severance|downsizing)\b/i },
  { tag: "careers", test: /\b(hiring|hires|unemployment|job market|salar(?:y|ies)|wages?|promotion|resign(?:s|ed|ation)?|workforce)\b/i },
  { tag: "crypto", test: /\b(bitcoin|ethereum|crypto(?:currency)?|blockchain|altcoins?)\b/i },
  { tag: "soccer", test: /\b(soccer|football|premier league|champions league|world cup|fifa|goalkeeper|la liga|serie a|bundesliga|mls)\b/i },
  { tag: "fitness", test: /\b(fitness|gyms?|marathon|workout|hyrox|yoga|triathlon)\b/i },
  { tag: "travel", test: /\b(travel|airlines?|flights?|hotels?|airports?|tourism|cruise)\b/i },
  { tag: "realestate", test: /\b(real estate|housing|mortgage|home prices|property prices|rents?|rental)\b/i },
  { tag: "nightlife", test: /\b(nightlife|nightclub|club opening|restaurants?|dining|bottle service)\b/i },
  { tag: "markets", test: /\b(stocks?|shares|markets?|wall street|nasdaq|s&p|dow|bonds?|inflation|federal reserve|fed|interest rates|forex|currenc(?:y|ies))\b/i },
  { tag: "tech", test: /\b(tech|software|chipmaker|semiconductor|artificial intelligence|startup|ai)\b/i },
  { tag: "business", test: /\b(company|companies|earnings|revenue|profits?|merger|acquisition|\bipo\b|banks?)\b/i },
];

/** Feed tags plus title keywords. Soccer and crypto win over the broader tag. */
export function matchTopicTags(title: string, seed: readonly string[] = []): string[] {
  const tags = new Set<string>();
  const list = Array.isArray(seed) ? seed : [];
  for (const tag of list) {
    const name = tag.toLowerCase();
    if (KNOWN.has(name)) tags.add(name);
  }
  for (const rule of KEYWORDS) {
    if (rule.test.test(title)) tags.add(rule.tag);
  }
  if (tags.has("soccer")) tags.delete("sports");
  if (tags.has("crypto")) tags.delete("tech");
  return TOPIC_TAGS.filter((tag) => tags.has(tag));
}
