'use strict';
function wikiData() {
  const icons = {},
    info = {};
  for (const id in ITEMS) {
    try {
      icons[id] = icon(id);
    } catch (e) {}
    try {
      const I = itemInfo(id);
      info[id] = { cat: I.cat[0], col: I.cat[1], what: I.what, help: I.help, where: I.where, value: I.value };
    } catch (e) {}
  }
  const por = (L) => charSprite(L, 'down', 0).toDataURL();
  const rtx = (c) =>
    [crossTxt(c.req), c.races ? c.races + ' street races won' : '', c.needTxt || '']
      .filter(Boolean)
      .join(' · ');
  return JSON.parse(
    JSON.stringify({
      items: ITEMS,
      icons,
      info,
      strains: STRAINS,
      hard: HARD,
      unl: UNL,
      fish: FISH,
      rods: RODS,
      baits: BAITS,
      gear: GEAR,
      props: PROPS,
      skills: SKILLS,
      perks: PERKS,
      caps: CAPS,
      xpl: XPL,
      ranks: RANKS,
      trinkets: TRINKETS,
      weapons: WEAPONS,
      loot: LOOT,
      wear: WEAR,
      furn: FURN,
      cars: CARS.map((c) => ({ ...c, pic: carPic(c), reqTxt: rtx(c) })),
      meals: MEALS,
      crew: CREW_ROLES,
      side: SKEYS2.map((k) => ({
        k,
        t: SIDE[k].t,
        need: SIDE[k].need,
        rw: SIDE[k].rw,
        steps: SIDE[k].steps.map((s) => ({ t: s.t, d: s.d })),
      })),
      story: STORY.map((c) => ({
        t: c.t,
        intro: c.intro,
        prod: c.prod,
        steps: c.steps.map((s) => ({ t: s.t, d: s.d })),
      })),
      districts: DISTRICTS,
      gates: GATE_INFO,
      contacts: Object.entries(CONTACTS).map(([k, c]) => ({
        k,
        name: c.name,
        spot: c.spot,
        por: por({ ...c.look, id: 'w' + k }),
      })),
      fam: {
        Jenn: por(JENN),
        Nathan: por(NATHAN),
        'Nicky Snorlax': por(LK.duke),
        Candy: por(LK.candy),
        Rex: por(LK.rex),
        Kane: por(LK.kane),
        Dez: por(RACERS.dez.look),
        Valentina: por(RACERS.val.look),
      },
      ach: ACH.map((a) => ({
        name: a.n,
        d: a.d,
        tiers: a.path ? ['Three steps along the path'] : achT(a).map((t) => achNum(a, t)),
        rw: a.rw.map((r) => achRwTxt(r)),
      })),
      stocks: STOCKS2,
      marks: MARKS,
      fest: FEST,
      guide: GUIDE,
      keepsakes: KEEPSAKES,
      cs: CS_LIST,
      deliv: DELIV,
      racers: RACERS,
      famM: FAM_M,
      apps: Object.entries(APPS).map(([name, a]) => ({ name, need: a.need || 0 })),
      bal: { finePerSev: BAL.finePerSev, lawyerPerSev: BAL.lawyerPerSev, priorsCap: BAL.priorsCap },
      crates: { odds: CRATE_ODDS, item: CR_ITEM_CHANCE, dupe: CRED_DUPE, buy: LOOT_CRED },
    }),
  );
}
$('cs').onclick = () => csNext();
$('csSkip').onclick = (e) => {
  e.stopPropagation();
  csEnd();
};

// ---------- DEV TOOLS (js/dev/dev.js) ----------
// Loads for whitelisted admins after Google sign-in (admins/{email or uid} in Firestore). On /dev/
// staging admins always get it; on the live site only with ?dev=1 in the address, so admins can
// play the real game normally. Tests and local copies (file://, localhost) load it with ?dev=1.
// Players never download it. The bridge lets dev.js read and set the game's script-level state.
const DEV_PARAM = /[?&]dev=1(&|$)/.test(location.search);
// Should a signed-in admin get the Dev panel here? Live needs ?dev=1; staging and tests always.
function devWanted(env) {
  return env !== 'live' || DEV_PARAM;
}
function devTools() {
  if (window.__devBridge) return;
  window.__devBridge = (src) => (0, eval)(src);
  const el = document.createElement('script');
  // Same cache-busting ?v= as the deployed scripts, so a new build never runs old dev tools. The deploy joins
  // the scripts into js/game.js (tools/deploy/join_scripts.py), so look for that tag too.
  const tag = document.querySelector('script[src*="js/test-hook.js"], script[src*="js/game.js"]');
  const v = ((tag || {}).src || '').split('?')[1];
  window.__devVersion = v ? '?' + v : '';
  el.src = 'js/dev/dev.js' + window.__devVersion;
  document.head.appendChild(el);
}
if (DEV_PARAM && (location.protocol === 'file:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)))
  devTools();

window.__g = {
  copSees,
  navTarget,
  celebrate,
  celLevel,
  bulkDay,
  restNight,
  festTick,
  festNight,
  promDay,
  promAsk,
  debtDay,
  laborMenu,
  bizDay,
  bizMenu,
  beatTick,
  beatDue,
  beatPlay,
  heatFloor,
  cstTalk,
  cstWants,
  cstPerk,
  bulkMenu,
  goalMenu,
  goalSet,
  goalTargets,
  laundryMenu,
  navFrame,
  runMenu,
  runStart,
  runEnter,
  runTick,
  runLoot,
  runCaught,
  runFinish,
  runSpot,
  runPay,
  runCut,
  ROUTES,
  HEISTS,
  get RUN() {
    return RUN;
  },
  errandsApp,
  billsMenu,
  contactsMenu,
  regMeet,
  rideTo,
  crewDrop,
  dropsMorning,
  crewPickup,
  stashView,
  stashesMenu,
  stashSpots,
  stashWhere,
  stashGo,
  cookIt,
  cookGame,
  mealSets,
  get CG() {
    return CG;
  },
  FL_EVENTS,
  flPlay,
  flNight,
  flMorning,
  flHome,
  flTick,
  flAway,
  flLieOdds,
  wantedStars,
  regAssign,
  regPick,
  buyerMenu,
  odEvent,
  csMode,
  csWant,
  courtHearing,
  courtSummons,
  clerkMenu,
  servicePick,
  startService,
  goCourt,
  courtTick,
  tavRegister,
  trivia,
  TRIVIA,
  genTalk,
  sq,
  HARD,
  HOME,
  potAct,
  labMenu,
  farmMenu,
  potSets,
  get PO() {
    return PO;
  },
  poEnd,
  poAct,
  poStyleFor,
  PO_STYLES,
  quickFights,
  fight,
  arcadePlay,
  get ARC() {
    return ARC;
  },
  save,
  saveText,
  storeBackup,
  pauseMenu,
  newState,
  openCrate,
  openAllCrates,
  crateInfo,
  crGrant,
  cratesOpenable,
  CR_POOL,
  giveCrate,
  paydayModal,
  achList,
  achCheck,
  achDone,
  achTotal,
  lootList,
  slyLootMenu,
  migrateRewards,
  LOOT_CRED,
  CRED_DUPE,
  ACH,
  NEWT,
  hangarMenu,
  tealMenu,
  ferryMenu,
  FERRY,
  dinerMenu: () => dinerMenu({ name: 'ROUTE 9 DINER' }),
  chopMenu,
  resortMenu,
  yachtMenu,
  pitMenu,
  prizeMenu,
  poolGame,
  dartGame,
  jukebox,
  frenzyMult,
  DISTRICTS,
  AU,
  soundMenu,
  sfxAt,
  auSpatial,
  auRoom,
  musicNowName,
  get SC() {
    return SC;
  },
  get AS() {
    return AS;
  },
  scapeEnv,
  bedTargets,
  evPick,
  evPlay,
  stepSurface,
  stepSfx,
  stemsCover,
  asCount,
  asReady,
  songList,
  nightAmt,
  stormy,
  volSet,
  volToggleMute,
  musicWant,
  sfx,
  spr: (L, d, f) => charSprite(L, d, f).toDataURL(),
  creator,
  setNames,
  nmFix,
  pawsApp,
  petMenu,
  petNight,
  petFind,
  petSprite,
  newPet,
  PET_TYPES,
  get S() {
    return S;
  },
  wikiData,
  csPlay,
  get CS() {
    return CS;
  },
  csNext,
  csEnd,
  closeModal,
  phoneMenu,
  cookMenu,
  crewMenu,
  carMenu,
  toggleDrive,
  act,
  PAD,
  moveInput,
  tw,
  raceMenu,
  lawyerMenu,
  courtCase,
  bankMenu,
  deliveryMenu,
  calendarApp,
  bust,
  dukeNight,
  seasonName,
  endDay,
  genBoard,
  get npcs() {
    return npcs;
  },
  get fishing() {
    return fishing;
  },
  set fishing(v) {
    fishing = v;
  },
  startFishing,
  fishPress,
  goInside,
  addItem,
  syncSide,
  copStop,
  netMenu,
  peteMenu,
  familyMenu,
  famGoOut: (w) => famGoOut(w),
  casino: () => {
    closeModal();
    tblOpen('bj');
  },
  casinoRL: () => {
    closeModal();
    tblOpen('rl');
  },
  casinoCR: () => {
    closeModal();
    tblOpen('cr');
  },
  casinoSL: () => {
    closeModal();
    tblOpen('sl');
  },
  casinoDL: () => {
    closeModal();
    tblOpen('dl');
  },
  sideTalk,
  heistRun,
  pawnMenu,
  slyMenu,
  journal,
  mugEvent,
  CAR_SPOTS,
  HOUSE_SPOTS,
  collCount,
  townFree,
  findWalk,
  getInteractable,
};
