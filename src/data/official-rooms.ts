/**
 * Official directory records. No lines and no bots are stored here.
 * Membership is not stored here: a new on-device session joins these ids,
 * and loading a saved session does not.
 * Ids stay out of RETIRED_ROOM_IDS so stripRetiredStock does not delete them.
 * Load inserts any id that is missing and leaves rooms already on the device alone.
 */

export interface OfficialRoom {
  id: string;
  name: string;
  category: string;
  blurb: string;
  hashtags: readonly string[];
}

export interface OfficialRoomRecord {
  id: string;
  name: string;
  category: string;
  blurb: string;
  hashtags: string[];
  createdBy: "";
  createdAt: number;
  listeners: 0;
  official: true;
}

export const OFFICIAL_ROOMS: readonly OfficialRoom[] = [
  {
    id: "dir_01",
    name: "The Street Sweeper",
    category: "Redundancy & Layoffs",
    blurb:
      'Real-time tracking of badge deactivations, sudden "gardening leave" announcements, and which desk is quietly clearing out its monitors before Friday afternoon.',
    hashtags: ["redundancy", "layoffs"],
  },
  {
    id: "dir_02",
    name: "Bagholders Anonymous",
    category: "Markets & P&L",
    blurb:
      'A safe space to confess catastrophic directional bets, margin calls, and why your "sure-thing" macro thesis got blown up by a central bank footnote.',
    hashtags: ["markets", "pnl"],
  },
  {
    id: "dir_03",
    name: "Golden Handcuff Appraisal",
    category: "Compensation & Bonuses",
    blurb:
      "Unfiltered benchmarking of base-to-bonus ratios, deferred stock vestings, and which shops are paying out in actual cash versus monopoly money.",
    hashtags: ["compensation", "bonuses"],
  },
  {
    id: "dir_04",
    name: "HR's Worst Nightmare",
    category: "Unspeakable Company Scandals",
    blurb:
      'Whisper-network dispatches on compliance cover-ups, expense-account crimes, and managing directors who suddenly "decided to spend more time with family."',
    hashtags: ["scandals"],
  },
  {
    id: "dir_05",
    name: "The Title Inflation Index",
    category: "Promotion News",
    blurb:
      "Analyzing the annual parade of newly minted Vice Presidents and Managing Directors whose responsibilities stayed identical while their ego tripled.",
    hashtags: ["promotions"],
  },
  {
    id: "dir_06",
    name: "Sub-60 or Bust",
    category: "Hyrox & Hybrid Fitness",
    blurb:
      "Obsessive pacing splits, sled-push trauma, and comparing blood lactate levels with guys who treat a functional fitness race like an IPO roadshow.",
    hashtags: ["hyrox", "fitness"],
  },
  {
    id: "dir_07",
    name: "Midtown & LKF Talent Scouts",
    category: "Hot Girls & Nightlife",
    blurb:
      "Field reports on the highest-alpha happy hour spots, bottle-service economics, and avoiding running into your married MD at 2:00 AM.",
    hashtags: ["nightlife"],
  },
  {
    id: "dir_08",
    name: "The Kitchen Sink",
    category: "Pickleball & Racquet Sports",
    blurb:
      "Trash talk, court bookings, and hyper-competitive doubles matches where ex-college athletes take out their bonus-pool rage on a plastic wiffle ball.",
    hashtags: ["pickleball", "racquet"],
  },
  {
    id: "dir_09",
    name: "Sunday League Champions League",
    category: "Soccer & Turf Wars",
    blurb:
      "Match threads, fantasy league extortion, and arranging five-a-side games where half the midfield pulls a hamstring before halftime.",
    hashtags: ["soccer", "turf"],
  },
  {
    id: "dir_10",
    name: "The 5 AM Uber Club",
    category: "Grind Culture & Burnout",
    blurb:
      "Solidarity for the sleep-deprived zombies commuting in the dark, comparing espresso intake, and debating whether early retirement is a myth.",
    hashtags: ["burnout", "grind"],
  },
  {
    id: "dir_11",
    name: "Liquidity Crisis",
    category: "Expense Accounts & Client Dining",
    blurb:
      "Reviewing Michelin-starred steakhouses, sneaking personal bottles onto corporate tabs, and surviving compliance audits on suspiciously high bar receipts.",
    hashtags: ["expenses", "dining"],
  },
  {
    id: "dir_12",
    name: "Dead Cat Bounce",
    category: "Exit Opportunities & Recruiting",
    blurb:
      "Discreetly trading headhunter contacts, evaluating buy-side poaching offers, and figuring out how to escape sell-side purgatory before the next restructuring.",
    hashtags: ["recruiting", "exits"],
  },
  {
    id: "dir_13",
    name: "The Glassdoor Graveyard",
    category: "Firm Culture & Toxicity",
    blurb:
      "Brutally honest reviews of sweatshop desks, micromanaging VPs, and which banks still force analysts to format pitchbooks at 3:00 AM on a Sunday.",
    hashtags: ["culture", "toxicity"],
  },
  {
    id: "dir_14",
    name: "Delta-Neutral Dating",
    category: "Relationships & Divorces",
    blurb:
      "Navigating prenup negotiations, explaining 80-hour workweeks to Hinge dates, and calculating the exact P&L hit of a second divorce.",
    hashtags: ["relationships", "divorce"],
  },
  {
    id: "dir_15",
    name: "Patagonia Vest Index",
    category: "Menswear & Flexing",
    blurb:
      "Roasting terrible bespoke tailoring, debating GMT waitlists, and spotting which junior analyst spent his entire signing bonus on a single watch.",
    hashtags: ["menswear", "flexing"],
  },
  {
    id: "dir_16",
    name: "Phantom Alpha",
    category: "Sell-Side Research & Macro",
    blurb:
      "Shredding useless 90-page strategy notes, mocking consensus price targets, and hunting for the one actual trade idea buried in your inbox.",
    hashtags: ["research", "macro"],
  },
  {
    id: "dir_17",
    name: "Compliance Red Flag",
    category: "Insider Rumors & M&A",
    blurb:
      "Speculating on unannounced mergers, regulatory probes, and mysterious trading volume spikes that definitely happened purely by coincidence.",
    hashtags: ["rumors", "mergers"],
  },
  {
    id: "dir_18",
    name: "The Severance Package",
    category: "Garden Leave & Funemployment",
    blurb:
      "Maximizing payout negotiations, trading tips on stretching healthcare benefits, and bragging about midday golf rounds while former colleagues sweat on the desk.",
    hashtags: ["garden-leave", "funemployment"],
  },
  {
    id: "dir_19",
    name: "Tren & Bloomberg Terminals",
    category: "Gym Bro Finance",
    blurb:
      "Macro-tracking, peptide rumors, and guys who care more about hitting a 405-pound deadlift than hitting their quarterly revenue budget.",
    hashtags: ["gym", "finance"],
  },
  {
    id: "dir_20",
    name: "The P&L Confessional",
    category: "Trader Psychology & Tilt",
    blurb:
      "Venting about getting stopped out at the exact tick before a massive reversal and sharing coping mechanisms that don't involve throwing a headset.",
    hashtags: ["psychology", "tilt"],
  },
  {
    id: "dir_21",
    name: "Off-Site Survivors",
    category: "Corporate Retreats & Boondoggles",
    blurb:
      "Live-blogging mandatory team-building exercises, awkward karaoke sessions, and executive town halls full of meaningless corporate buzzwords.",
    hashtags: ["retreats", "boondoggles"],
  },
  {
    id: "dir_22",
    name: "Carry Trade & Chill",
    category: "Private Equity & Hedge Funds",
    blurb:
      "Comparing fund performance, mocking 2-and-20 fee structures, and debating whether mega-funds are just asset-gathering retirement homes.",
    hashtags: ["private-equity", "hedge-funds"],
  },
  {
    id: "dir_23",
    name: "The Intern Meatgrinder",
    category: "Junior Talent & Recruiting",
    blurb: "Sharing the dumbest questions asked by summer interns and placing bets on who survives the return-offer cut.",
    hashtags: ["juniors", "recruiting"],
  },
  {
    id: "dir_24",
    name: "Flight Risk",
    category: "Travel, Lounges & Airline Status",
    blurb:
      "Optimizing business-class upgrades, complaining about delayed red-eyes, and judging colleagues who still fly economy on regional hops.",
    hashtags: ["travel", "lounges"],
  },
  {
    id: "dir_25",
    name: "Exit Liquidity",
    category: "Crypto, Memes & Degenerate Bets",
    blurb:
      "Shameless shilling of illiquid altcoins, zero-DTE options gambles, and side-hustles meant to fund a quiet exit from the industry.",
    hashtags: ["crypto", "memes"],
  },
  {
    id: "dir_26",
    name: "Mark-to-Fantasy",
    category: "Private Credit & Illiquid Assets",
    blurb:
      "Roasting valuation models that somehow never drop in a bear market and guessing which direct lender is hiding a dozen silent defaults.",
    hashtags: ["private-credit", "illiquid"],
  },
  {
    id: "dir_27",
    name: "The Clawback Lounge",
    category: "Compliance & Legal Nightmares",
    blurb:
      "Swapping war stories about FINRA inquiries, personal trading violations, and why you should never put anything in writing on corporate chat.",
    hashtags: ["compliance", "legal"],
  },
  {
    id: "dir_28",
    name: "Padel & Panic Attacks",
    category: "Racquet Sports & Networking",
    blurb:
      "Organizing glass-court doubles matches where guys with $400 rackets try to network with fund managers between poorly executed bandejas.",
    hashtags: ["racquet", "networking"],
  },
  {
    id: "dir_29",
    name: "LKF & Soho Casualties",
    category: "Nightlife & After-Hours",
    blurb:
      "Trading war stories from Central to Midtown about lost corporate Amex cards, questionable VIP table splits, and showing up to the desk in yesterday's suit.",
    hashtags: ["nightlife", "after-hours"],
  },
  {
    id: "dir_30",
    name: "The Quiet Firing Squad",
    category: "Performance Reviews & PIPs",
    blurb:
      "Decoding passive-aggressive HR feedback, spotting the signs of a Performance Improvement Plan, and preparing an exit strategy before bonus day.",
    hashtags: ["reviews", "pips"],
  },
  {
    id: "dir_31",
    name: "Sovereign Risk & Hangovers",
    category: "Emerging Markets & FX",
    blurb:
      "Comparing notes on currency pegs snapping at 3:00 AM, central bank governors getting fired overnight, and surviving international client roadshows.",
    hashtags: ["emerging-markets", "fx"],
  },
  {
    id: "dir_32",
    name: "Cold Plunge & Capital Gains",
    category: "Biohacking & Wellness",
    blurb:
      "Mocking $15,000 home ice baths, continuous glucose monitors, and guys who think morning sunlight offsets a diet of Adderall and steak.",
    hashtags: ["biohacking", "wellness"],
  },
  {
    id: "dir_33",
    name: "The Second-Home Syndrome",
    category: "Real Estate & Hamptons/Peak Flexing",
    blurb:
      "Complaining about property taxes, private school waitlists, and renovation delays on weekend properties nobody actually has time to visit.",
    hashtags: ["real-estate", "hamptons"],
  },
  {
    id: "dir_34",
    name: "Pitchbook Purgatory",
    category: "Investment Banking & M&A",
    blurb: 'Commiserating over "pls fix" emails sent at 1:45 AM, misaligned logos, and deals that die five minutes before signing.',
    hashtags: ["banking", "mergers"],
  },
  {
    id: "dir_35",
    name: "Fantasy Premier League & Insider Tips",
    category: "Soccer & Gambling",
    blurb:
      "Trash-talking weekly captain picks, side-betting on Champions League knockouts, and blaming VAR for ruining your weekend mood.",
    hashtags: ["soccer", "gambling"],
  },
  {
    id: "dir_36",
    name: "The Expat Golden Cage",
    category: "Relocation & Tax Arbitrage",
    blurb:
      "Debating low-tax jurisdictions, complaining about housing allowances being cut, and calculating whether moving back home is financial suicide.",
    hashtags: ["relocation", "tax"],
  },
  {
    id: "dir_37",
    name: "Alimony & Alpha",
    category: "Divorce Law & Asset Protection",
    blurb:
      "Sharing recommendations for ruthless family lawyers, offshore trust structures, and how to hide your carried interest before the papers are served.",
    hashtags: ["divorce", "asset-protection"],
  },
  {
    id: "dir_38",
    name: "Short Squeeze Survivors",
    category: "Hedge Fund Blowups",
    blurb:
      "Post-mortems on crowded trades gone horribly wrong, prime broker margin calls, and watching a flagship fund unwind in real time.",
    hashtags: ["hedge-funds", "blowups"],
  },
  {
    id: "dir_39",
    name: "The Run Club Syndicate",
    category: "Marathons & Endurance Flexing",
    blurb:
      "Strava screenshot comparisons, carbon-plate shoe debates, and guys who treat a Sunday morning 10K like a hostile takeover.",
    hashtags: ["marathons", "endurance"],
  },
  {
    id: "dir_40",
    name: "Bottle Service Economics",
    category: "Nightlife & Client Entertainment",
    blurb:
      "Calculating the exact ROI of buying sparklers for a prospective LP and exposing clubs that water down the tequila.",
    hashtags: ["nightlife", "entertainment"],
  },
  {
    id: "dir_41",
    name: "The Analyst Blacklist",
    category: "Recruiting & Toxic Bosses",
    blurb:
      "Anonymous warnings about the specific MDs and Portfolio Managers who churn through three juniors every six months.",
    hashtags: ["recruiting", "bosses"],
  },
  {
    id: "dir_42",
    name: "Private Jet & Public Debt",
    category: "Aviation & Luxury Travel",
    blurb:
      "Comparing NetJets fractions, complaining about Teterboro delays, and mocking founders flying Gulfstreams while burning investor cash.",
    hashtags: ["aviation", "travel"],
  },
  {
    id: "dir_43",
    name: "The Pension Fund Gravy Train",
    category: "Institutional Allocators",
    blurb:
      "Roasting slow-moving endowment committees, five-hour due diligence lunches, and consultants who take six months to allocate ten million dollars.",
    hashtags: ["allocators", "institutional"],
  },
  {
    id: "dir_44",
    name: "Zone 2 & Zero Sleep",
    category: "Fitness & Recovery",
    blurb:
      "Obsessing over resting heart rates, Whoop recovery scores, and trying to hit hypertrophy goals on four hours of broken sleep.",
    hashtags: ["fitness", "recovery"],
  },
  {
    id: "dir_45",
    name: "The Whistleblower Hotline",
    category: "Corporate Fraud & Accounting Tricks",
    blurb:
      "Dissecting suspiciously adjusted EBITDA metrics, creative revenue recognition, and companies one audit away from collapse.",
    hashtags: ["fraud", "accounting"],
  },
  {
    id: "dir_46",
    name: "Yacht Week & Margin Calls",
    category: "Summer Vacations & Regret",
    blurb: "Coordinating Mediterranean boat charters while nervously refreshing market futures on spotty offshore Wi-Fi.",
    hashtags: ["vacations", "regret"],
  },
  {
    id: "dir_47",
    name: "The Counter-Offer Trap",
    category: "Compensation & Job Hopping",
    blurb:
      "Debating whether to take the retention package your current boss suddenly found after you handed in your resignation letter.",
    hashtags: ["compensation", "job-hopping"],
  },
  {
    id: "dir_48",
    name: "Dink Responsibly",
    category: "Pickleball Tournaments & Trash Talk",
    blurb:
      "Settling line-call disputes, organizing desk-versus-desk ladders, and mocking tennis purists who still refuse to touch a paddle.",
    hashtags: ["pickleball", "tournaments"],
  },
  {
    id: "dir_49",
    name: "The Succession Circus",
    category: "C-Suite Drama & Boardroom Coups",
    blurb:
      "Live-commentating on billionaire founder meltdowns, hostile board shakeups, and outgoing CEOs walking away with nine-figure parachutes.",
    hashtags: ["c-suite", "coups"],
  },
  {
    id: "dir_50",
    name: "Out Of Office Forever",
    category: "FIRE & Early Retirement",
    blurb:
      "Calculating the exact net worth required to delete Bloomberg, block your MD's number, and never look at an Excel spreadsheet again.",
    hashtags: ["fire", "retirement"],
  },
];

const OFFICIAL_IDS = new Set(OFFICIAL_ROOMS.map((room) => room.id));

export function isOfficialRoomId(id: string): boolean {
  return OFFICIAL_IDS.has(id);
}

/** Stored shape for a directory room. `createdBy` is blank because the id is not a person. */
export function officialRoomRecords(createdAt: number): OfficialRoomRecord[] {
  return OFFICIAL_ROOMS.map((room) => ({
    id: room.id,
    name: room.name,
    category: room.category,
    blurb: room.blurb,
    hashtags: [...room.hashtags],
    createdBy: "",
    createdAt,
    listeners: 0,
    official: true,
  }));
}
