/* What several parts of the app change: the pot, the bets on the table, the rules in force and what is open.
   Each has one home here, so a part never reaches into another to change it. Anything only one part changes stays in that part.
   Values are replaced or changed in place; the screens redraw through redraw() in view.svelte.ts. */
type Bets = Record<string, number>;

class State {
  /* ---- money */
  WALLET: number = 200; // the pot
  PCOINS: any[] = []; // practice coins on the table, not collected yet

  /* ---- the rules in force */
  RULES: any = {};
  EDGE = 0; // the house edge under RULES
  BC: Record<string, any> = {}; // moves already worked out under RULES

  /* ---- timing: a tap skips what is moving */
  SKIP = false;
  PEND: any = null; // what a waiting hand does with the next answer
  SWIPED = 0; // when the last swipe ended, so its click is not a tap

  /* ---- blackjack */
  SIDE: Bets = {pp: 0, top: 0, t3: 0}; // your side bets
  BEHIND: Bets = {}; // bets behind the others, by seat
  BEHSIDE: Record<string, any> = {};
  CHIPB = 10; // the chip in your hand
  BSTK: any[] = []; // bets in the order they went down, for Undo
  RBOK = false;
  CM = 'bet';
  REVR: any = null; // turns the dealer's last card, while it waits for your tap
  SPN = '';

  /* ---- roulette */
  RB: Bets = {}; // your bets
  RBB: Record<string, any> = {}; // everyone else's
  RBNEW = false;
  RSTK: any[] = [];
  RLAST: any = null;
  RCHIP = 2;
  RSPIN = false; // the wheel is turning
  RHIST: any = [];
  RCALL: Record<string, any> = {};
  DROPGO: any = null; // drops the ball, while it waits for your tap
  DROPARM = false;
  DROPEARLY = false;
  RINGON = false; // the bet ring is open

  /* ---- Practice */
  DR: any = null; // the hand being asked
  PB: Record<string, any> = {}; // best runs
  PTLAST = '';
  BGOT: any = null; // badges earned
  BCT = 0;

  /* ---- the strategy card */
  CHSEC = 'H';
  CHCOL = 0;
  CSEL: any = null; // the square or bet it explains
  RCSEC = 'pay';
  chartDirty = true;

  /* ---- the player card and Settings */
  PCS = ''; // what is open on its front: s streak, p badges, t trophies
  PCP: any = null; // what is picked in it
  PCAR: any = null; // career mode's place on it, once unlocked
  PSWP = false;
  SROW = ''; // the open row in Settings

  /* ---- History */
  HO: any = null; // the open session
  HSEC = 'rounds';
  HX: any = null; // made-up rounds, on the welcome tour only
  DH: any = null; // daily totals

  /* ---- the Shop */
  SHF = 'all';

  /* ---- popups and random events */
  FMPOP = false;
  MSS = 0;
  FXT = 0;
  DWQ = false;
  WASK = 0;
  SHAKEOK = false; // the phone let us feel shakes, this visit

  /* ---- parts that load only when they are needed */
  Career: any = null;
  Arcade: any = null; // After hours
  Friends: any = null;
  Music: any = null;
  TIPX: any = null; // career mode's extra line on a result, from the manager you won
}

export const app = new State();
