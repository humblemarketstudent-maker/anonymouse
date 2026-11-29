import { describe, expect, it } from "vitest";
import { normalizeHashtag } from "@/lib/hashtags";
import { OFFICIAL_ROOMS, isOfficialRoomId } from "@/data/official-rooms";
import { RETIRED_ROOM_IDS, RETIRED_USER_IDS } from "@/data/retired-stock";

/** Titles, categories, and descriptions, in directory order. */
const COPY: readonly (readonly [string, string, string])[] = [
  [
    "The Street Sweeper",
    "Redundancy & Layoffs",
    'Real-time tracking of badge deactivations, sudden "gardening leave" announcements, and which desk is quietly clearing out its monitors before Friday afternoon.',
  ],
  [
    "Bagholders Anonymous",
    "Markets & P&L",
    'A safe space to confess catastrophic directional bets, margin calls, and why your "sure-thing" macro thesis got blown up by a central bank footnote.',
  ],
  [
    "Golden Handcuff Appraisal",
    "Compensation & Bonuses",
    "Unfiltered benchmarking of base-to-bonus ratios, deferred stock vestings, and which shops are paying out in actual cash versus monopoly money.",
  ],
  [
    "HR's Worst Nightmare",
    "Unspeakable Company Scandals",
    'Whisper-network dispatches on compliance cover-ups, expense-account crimes, and managing directors who suddenly "decided to spend more time with family."',
  ],
  [
    "The Title Inflation Index",
    "Promotion News",
    "Analyzing the annual parade of newly minted Vice Presidents and Managing Directors whose responsibilities stayed identical while their ego tripled.",
  ],
  [
    "Sub-60 or Bust",
    "Hyrox & Hybrid Fitness",
    "Obsessive pacing splits, sled-push trauma, and comparing blood lactate levels with guys who treat a functional fitness race like an IPO roadshow.",
  ],
  [
    "Midtown & LKF Talent Scouts",
    "Hot Girls & Nightlife",
    "Field reports on the highest-alpha happy hour spots, bottle-service economics, and avoiding running into your married MD at 2:00 AM.",
  ],
  [
    "The Kitchen Sink",
    "Pickleball & Racquet Sports",
    "Trash talk, court bookings, and hyper-competitive doubles matches where ex-college athletes take out their bonus-pool rage on a plastic wiffle ball.",
  ],
  [
    "Sunday League Champions League",
    "Soccer & Turf Wars",
    "Match threads, fantasy league extortion, and arranging five-a-side games where half the midfield pulls a hamstring before halftime.",
  ],
  [
    "The 5 AM Uber Club",
    "Grind Culture & Burnout",
    "Solidarity for the sleep-deprived zombies commuting in the dark, comparing espresso intake, and debating whether early retirement is a myth.",
  ],
  [
    "Liquidity Crisis",
    "Expense Accounts & Client Dining",
    "Reviewing Michelin-starred steakhouses, sneaking personal bottles onto corporate tabs, and surviving compliance audits on suspiciously high bar receipts.",
  ],
  [
    "Dead Cat Bounce",
    "Exit Opportunities & Recruiting",
    "Discreetly trading headhunter contacts, evaluating buy-side poaching offers, and figuring out how to escape sell-side purgatory before the next restructuring.",
  ],
  [
    "The Glassdoor Graveyard",
    "Firm Culture & Toxicity",
    "Brutally honest reviews of sweatshop desks, micromanaging VPs, and which banks still force analysts to format pitchbooks at 3:00 AM on a Sunday.",
  ],
  [
    "Delta-Neutral Dating",
    "Relationships & Divorces",
    "Navigating prenup negotiations, explaining 80-hour workweeks to Hinge dates, and calculating the exact P&L hit of a second divorce.",
  ],
  [
    "Patagonia Vest Index",
    "Menswear & Flexing",
    "Roasting terrible bespoke tailoring, debating GMT waitlists, and spotting which junior analyst spent his entire signing bonus on a single watch.",
  ],
  [
    "Phantom Alpha",
    "Sell-Side Research & Macro",
    "Shredding useless 90-page strategy notes, mocking consensus price targets, and hunting for the one actual trade idea buried in your inbox.",
  ],
  [
    "Compliance Red Flag",
    "Insider Rumors & M&A",
    "Speculating on unannounced mergers, regulatory probes, and mysterious trading volume spikes that definitely happened purely by coincidence.",
  ],
  [
    "The Severance Package",
    "Garden Leave & Funemployment",
    "Maximizing payout negotiations, trading tips on stretching healthcare benefits, and bragging about midday golf rounds while former colleagues sweat on the desk.",
  ],
  [
    "Tren & Bloomberg Terminals",
    "Gym Bro Finance",
    "Macro-tracking, peptide rumors, and guys who care more about hitting a 405-pound deadlift than hitting their quarterly revenue budget.",
  ],
  [
    "The P&L Confessional",
    "Trader Psychology & Tilt",
    "Venting about getting stopped out at the exact tick before a massive reversal and sharing coping mechanisms that don't involve throwing a headset.",
  ],
  [
    "Off-Site Survivors",
    "Corporate Retreats & Boondoggles",
    "Live-blogging mandatory team-building exercises, awkward karaoke sessions, and executive town halls full of meaningless corporate buzzwords.",
  ],
  [
    "Carry Trade & Chill",
    "Private Equity & Hedge Funds",
    "Comparing fund performance, mocking 2-and-20 fee structures, and debating whether mega-funds are just asset-gathering retirement homes.",
  ],
  [
    "The Intern Meatgrinder",
    "Junior Talent & Recruiting",
    "Sharing the dumbest questions asked by summer interns and placing bets on who survives the return-offer cut.",
  ],
  [
    "Flight Risk",
    "Travel, Lounges & Airline Status",
    "Optimizing business-class upgrades, complaining about delayed red-eyes, and judging colleagues who still fly economy on regional hops.",
  ],
  [
    "Exit Liquidity",
    "Crypto, Memes & Degenerate Bets",
    "Shameless shilling of illiquid altcoins, zero-DTE options gambles, and side-hustles meant to fund a quiet exit from the industry.",
  ],
  [
    "Mark-to-Fantasy",
    "Private Credit & Illiquid Assets",
    "Roasting valuation models that somehow never drop in a bear market and guessing which direct lender is hiding a dozen silent defaults.",
  ],
  [
    "The Clawback Lounge",
    "Compliance & Legal Nightmares",
    "Swapping war stories about FINRA inquiries, personal trading violations, and why you should never put anything in writing on corporate chat.",
  ],
  [
    "Padel & Panic Attacks",
    "Racquet Sports & Networking",
    "Organizing glass-court doubles matches where guys with $400 rackets try to network with fund managers between poorly executed bandejas.",
  ],
  [
    "LKF & Soho Casualties",
    "Nightlife & After-Hours",
    "Trading war stories from Central to Midtown about lost corporate Amex cards, questionable VIP table splits, and showing up to the desk in yesterday's suit.",
  ],
  [
    "The Quiet Firing Squad",
    "Performance Reviews & PIPs",
    "Decoding passive-aggressive HR feedback, spotting the signs of a Performance Improvement Plan, and preparing an exit strategy before bonus day.",
  ],
  [
    "Sovereign Risk & Hangovers",
    "Emerging Markets & FX",
    "Comparing notes on currency pegs snapping at 3:00 AM, central bank governors getting fired overnight, and surviving international client roadshows.",
  ],
  [
    "Cold Plunge & Capital Gains",
    "Biohacking & Wellness",
    "Mocking $15,000 home ice baths, continuous glucose monitors, and guys who think morning sunlight offsets a diet of Adderall and steak.",
  ],
  [
    "The Second-Home Syndrome",
    "Real Estate & Hamptons/Peak Flexing",
    "Complaining about property taxes, private school waitlists, and renovation delays on weekend properties nobody actually has time to visit.",
  ],
  [
    "Pitchbook Purgatory",
    "Investment Banking & M&A",
    'Commiserating over "pls fix" emails sent at 1:45 AM, misaligned logos, and deals that die five minutes before signing.',
  ],
  [
    "Fantasy Premier League & Insider Tips",
    "Soccer & Gambling",
    "Trash-talking weekly captain picks, side-betting on Champions League knockouts, and blaming VAR for ruining your weekend mood.",
  ],
  [
    "The Expat Golden Cage",
    "Relocation & Tax Arbitrage",
    "Debating low-tax jurisdictions, complaining about housing allowances being cut, and calculating whether moving back home is financial suicide.",
  ],
  [
    "Alimony & Alpha",
    "Divorce Law & Asset Protection",
    "Sharing recommendations for ruthless family lawyers, offshore trust structures, and how to hide your carried interest before the papers are served.",
  ],
  [
    "Short Squeeze Survivors",
    "Hedge Fund Blowups",
    "Post-mortems on crowded trades gone horribly wrong, prime broker margin calls, and watching a flagship fund unwind in real time.",
  ],
  [
    "The Run Club Syndicate",
    "Marathons & Endurance Flexing",
    "Strava screenshot comparisons, carbon-plate shoe debates, and guys who treat a Sunday morning 10K like a hostile takeover.",
  ],
  [
    "Bottle Service Economics",
    "Nightlife & Client Entertainment",
    "Calculating the exact ROI of buying sparklers for a prospective LP and exposing clubs that water down the tequila.",
  ],
  [
    "The Analyst Blacklist",
    "Recruiting & Toxic Bosses",
    "Anonymous warnings about the specific MDs and Portfolio Managers who churn through three juniors every six months.",
  ],
  [
    "Private Jet & Public Debt",
    "Aviation & Luxury Travel",
    "Comparing NetJets fractions, complaining about Teterboro delays, and mocking founders flying Gulfstreams while burning investor cash.",
  ],
  [
    "The Pension Fund Gravy Train",
    "Institutional Allocators",
    "Roasting slow-moving endowment committees, five-hour due diligence lunches, and consultants who take six months to allocate ten million dollars.",
  ],
  [
    "Zone 2 & Zero Sleep",
    "Fitness & Recovery",
    "Obsessing over resting heart rates, Whoop recovery scores, and trying to hit hypertrophy goals on four hours of broken sleep.",
  ],
  [
    "The Whistleblower Hotline",
    "Corporate Fraud & Accounting Tricks",
    "Dissecting suspiciously adjusted EBITDA metrics, creative revenue recognition, and companies one audit away from collapse.",
  ],
  [
    "Yacht Week & Margin Calls",
    "Summer Vacations & Regret",
    "Coordinating Mediterranean boat charters while nervously refreshing market futures on spotty offshore Wi-Fi.",
  ],
  [
    "The Counter-Offer Trap",
    "Compensation & Job Hopping",
    "Debating whether to take the retention package your current boss suddenly found after you handed in your resignation letter.",
  ],
  [
    "Dink Responsibly",
    "Pickleball Tournaments & Trash Talk",
    "Settling line-call disputes, organizing desk-versus-desk ladders, and mocking tennis purists who still refuse to touch a paddle.",
  ],
  [
    "The Succession Circus",
    "C-Suite Drama & Boardroom Coups",
    "Live-commentating on billionaire founder meltdowns, hostile board shakeups, and outgoing CEOs walking away with nine-figure parachutes.",
  ],
  [
    "Out Of Office Forever",
    "FIRE & Early Retirement",
    "Calculating the exact net worth required to delete Bloomberg, block your MD's number, and never look at an Excel spreadsheet again.",
  ],
];

describe("official room directory", () => {
  it("uses the 50 titles, categories, and descriptions verbatim", () => {
    expect(COPY).toHaveLength(50);
    expect(OFFICIAL_ROOMS.map((room) => [room.name, room.category, room.blurb])).toEqual(COPY);
    expect(OFFICIAL_ROOMS.map((room) => room.id)).toEqual(
      Array.from({ length: 50 }, (_, index) => `dir_${String(index + 1).padStart(2, "0")}`),
    );
  });

  it("stays out of the retired stock lists and uses searchable hashtags", () => {
    const retiredRooms = new Set(RETIRED_ROOM_IDS);
    const retiredUsers = new Set(RETIRED_USER_IDS);
    expect(new Set(OFFICIAL_ROOMS.map((room) => room.id)).size).toBe(50);
    expect(new Set(OFFICIAL_ROOMS.map((room) => room.name)).size).toBe(50);
    const dumped = JSON.stringify(OFFICIAL_ROOMS);
    expect(dumped).not.toContain("@");
    for (const room of OFFICIAL_ROOMS) {
      expect(retiredRooms.has(room.id)).toBe(false);
      expect(retiredUsers.has(room.id)).toBe(false);
      expect(isOfficialRoomId(room.id)).toBe(true);
      expect(room.hashtags.length).toBeGreaterThan(0);
      expect(room.hashtags.length).toBeLessThanOrEqual(5);
      for (const tag of room.hashtags) expect(normalizeHashtag(tag)).toBe(tag);
      expect(room.blurb.length).toBeLessThanOrEqual(400);
      expect(room.name.length).toBeLessThanOrEqual(64);
      expect(room.category.length).toBeLessThanOrEqual(80);
    }
    expect(isOfficialRoomId("room_market")).toBe(false);
    expect(OFFICIAL_ROOMS.find((room) => room.id === "dir_01")?.hashtags).toEqual(["redundancy", "layoffs"]);
    expect(OFFICIAL_ROOMS.find((room) => room.id === "dir_35")?.hashtags).toEqual(["soccer", "gambling"]);
  });
});
