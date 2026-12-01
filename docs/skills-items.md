# Skills and items

Skilling looks, gathering, cooking, fishing, firemaking, brewing, off-hand tools, perks, daily/weekly challenges, quests, achievements.

Part of the SkillQuest notes: start at `CLAUDE.md` (the rules every change follows). File numbers like 061 are the source files in `src/` (see `src/manifest.txt`).

- **Skilling looks** (`skills/114-s116-skilling-looks.js`): fire, cooking and fishing are drawn on the character, not as a
  progress bar (109 now only draws the "N left" count). The state travels as `ak` in the
  multiplayer position (1 fire, 2 cook, 3 fishing, 4 bite, 5 reeling, 6 caught, 7 smelt, 8 smith, 9 craft; `SQACT()`; 0-9 only, `cleanCh`/receiver clamp), the crouch is done in the
  outermost `cP` (whole character, gear included, re-drawn shorter at the knees), and other players' props via `SQPEERFX`.
- **Pet abilities** (`skills/116-s118-pet-abilities.js`): treelings (`SQPETAB.TREEL`, chance per kind, doubled on their own
  tree kind) add +1 of whatever log a chop just gave (outermost-at-the-time `attack` wrapper). Mushroom pets `pmush`/`pglow`
  (`SQPETAB.MP`) drop from `shroom` patches (`SQMUSHDROP=<kind>` forces it in tests), are drawn through `SQPETDRAW`, and
  registered in `SQNPET`/`LUX.PETS` like the other non-shop pets. Glowcap watches for P.hp drops in `upd` (damage is applied
  in many places, there is no single hurt function).
- **Button words** (`ui/118-s123-button-words.js`, `window.SQWORDS`): every 0.1 s the HIT (`a`) and EAT (`e`) buttons get
  the word for what they'd do now (`hitWord`/`eatWord`, following the same order as the `attack`/`eat` wrappers: build,
  facing someone, fishing, station, home furniture/chest/bed, monster in front, water, sign, the object's skill via
  `SKOF`), and a TALK button showing USE gets the thing's word (`useWord`). The `<small>` key hint is kept. When a new
  context is added to `attack`, `eat` or `talk`, add its word here too.
- **Main quest chapter two** (`world/128-s133-quest-chapter-two.js`, `window.SQCH2`): edits QS entries by name (slime
  quests `item:'slime'`, typeless Hollow slimes counted there; Night Watch type `night`; replaced duplicate quests;
  Grandmaster 150), moves The Road East after Gone Fishing, adds chapter two before Grandmaster and Legend of the Isles
  last. New types: `night`, `visit` (region key; done on arrival), `line` (a village line's `SQ_SIDE[k].completed`),
  `ib` (island bosses beaten, `ibk` in the save, recorded from `sqEvent('islandboss',id)`). Save `qv` 10; a qv 9 save is
  converted to names with the old order (`QOLD9`) then `qSkip`. Never reorder QS without such a name-based migration.
  102's tracker: `routeStep(region)` names the next voyage/boat upgrade on the way, `villNext([key])` the next village quest.
- **Achievements / collection log** (`ui/129-s134-achievements.js`, `window.SQACH`, START > Achievements, `ptab` 35): list
  `A` ({g,id,n,d,val(),goal,gold}); lifetime counters `C` (items arriving in a frame with that skill's XP, fires, kills,
  `ibw`, plus `SQACH.add(k)` from elsewhere: `trade` in 062, `duelw` in 130); checked once a second, one unlock at a time.
  Collection log categories `CATS` over `INAME` (first match wins, `eq_cu_` left out), seeded from bag/worn/pets on load.
  Saved as `ach` {c,d,col,rg}.
- **Off-hand** (`items/140`, `window.SQOFFHAND`): `eq_hoe` is slot `off` (kind `hoe`); `TL.hoe` = hoe in hand (farming code
  unchanged); outermost `occ`/`setSlot` handle it and drop 'hoe' from `SLOTS`; a hoe together with a bow/wand goes to the bag.
  X (124's `KA` 'off') = use off-hand: hoe → `attack()`, bow/wand → a synthetic right-click on `cv` at the cursor (082's code).
- **Mithril/adamant tools** (`items/141`): `eq_axe6/7`, `eq_pick6/7` = tool tiers 6/7 (same numbers and `TCOL` as the swords),
  anvil recipes from `mbar`/`abar`, `req:{s,l}` checked by the outermost `equipItem` (Woodcutting/Mining 30/45).
  Skill trees: `TREES[1|2].extra[30|45]`; Smithing's `ulSmith` (039) is rebuilt from `SM` after load and on `SQA.onApply`.
- **Perks**: production speed (039's `pSpeed`: level + `PSPD` perks) shortens 109's timed actions (`sqDo` divides the
  duration) instead of giving bonus XP. Flame Aura (`fi_aura`, 087) needs only the perk (`SQAURA`/`SQAURALIT`; 014's cave dark
  widens with it). fi_haven/fi_sacred act on all non-boss local monsters. `SELLB` (038) lists use functions where recipes grow.
- **Watering can off-hand** (140): `eq_can` slot `off` kind `can` (`TL.can`); hoe and can swap by themselves in the outermost
  `attack` (tillable ground with the can → hoe; dry crop with the hoe → can) and on the "Buy a watering can" message;
  `shootAim` (controller R1) uses hoe/can when that's the off-hand.
- **HIT never farms** (140, outermost `attack`): on every input HIT hides `TL.hoe`/`TL.can` for that call (`HID`); keyboard/mouse (`isPC`, no `GPON`) also gets
  `bowTarget` null. Touch: 082's `#aimb` shows TILL/WATER for a hoe/can off-hand (also in yards), a tap = `SQOFFHAND.use()`; hints via `SQOFFHINT(what)`. Off-hand use goes through `viaOff` (X, R1, the farming swaps) which skips the hiding.
- **Meals and food buffs** (`items/177-s184-meals.js`, `SQMEALS`): `window.SQFOODBUFF` {food:{b,s}} = eating it (outermost `eat`/`useFood`,
  by bag count drop) starts buff b for s s in 085's `LUX.BUFF` (085 lists/pills: str, iron, swift, wis, regen; wis = +20% XP in the
  outermost `addXp`, regen = 1 heart / 10 s in the outermost `upd`). Filled by 162 (Content food items' `buff`/`bs`) and 161b (Stats >
  Food & potions `buff`/`bs`). `window.SQSTOVE` = multi-ingredient stove meals (Content recipes `sk:'stove'`), listed under "Meals" in
  the outermost `stationHTML` and made by `stationAct('sv_<i>')`. COOKS entries with `st` are stove-only: 007's fire loop, 109, 110 and
  118 skip them (Stats > Recipes "Stove only"). Stats table fields can be `sel` [f,label,'sel',options|()=>options].
- **Fletching** (021 `makeFletch`; empty since Nov 23, see "Arrows and bows are smithed"): timed through 109's `sqDo('craft',n)` ("All" = as many as the materials allow); the generic
  "Made ..." line only when the recipe's own `f` didn't say anything (arrows say the arrow count, gear its name).
- **Pet powers** (`skills/180-s187-pet-powers.js`, `SQPETPOW`, Dev Suite > Pet powers): library `petab.<pet kind>` = {own (0 = its built-in
  ability off: `window.SQPETOFF(k)`, asked by 085's imp aggro, 098's fetchers, 116's treelings/mushling/glowcap), at
  melee|ranged|magic|aoe, ag hurt|near|yours, dmg, gr (+1 per 25 Attack/Archery/Magic), cd, rng, col, fx {slow,burn,poison,freeze:
  [%,s]} (the game's own n.slow/burn/poison/frozen), heal {h,e}, fetch {k,n,e}, ex {s skill (-1 any gathering),c}, xp, gold, guard}.
  Attacks come from where the pet is drawn (093's `PST.get('me')`, the imp's state); a melee pet is moved next to the monster and
  093's `petFollow` walks it back. Peers see the attacks via fx `pa` (`SQFXH.pa`, looks only). Powers are appended to `IDESC.pet_<k>`.
  A new pet with a built-in ability should check `SQPETOFF` and get a line in the tab's `own()`.
- **Eating / campfire cooking** (`ui/181-s188-better-eating.js`, `SQEATPICK`): the outermost `eat` moves the chosen food to the front of
  `FOODS` for the call (pinned `eatp` in the save, else smallest heal that covers what's missing, else least healing; potions and
  `SQFOODBUFF` meals left for USE; "You're full." at full health + food 95). At a fire with 2+ cookable kinds it opens a picker
  (`ptab` 41); a picked kind runs as 109's `sqDo('cook')` whose steps call `eat()` (BYPASS) with that COOKS entry moved first.
- **Cook everything at the stove** (`skills/270-s278-stove-cook-everything.js`, `window.SQCOOKALL`, Nov 22, Jace, check 92): the outermost
  `stationHTML` puts a `ckall` row before the stove's first `ck_` row when 2+ raw kinds (first COOKS entry per raw, level allowed) are
  in the bag/chests; `stationAct('ckall')` starts one `sqDo('cook', total)` whose steps call `stationAct('ck_<first kind left>')` (022's
  one-per-step cook, 039's burn saves and perks, chests lent by 033/109) and reset `SQDO.n`/`tot` from what's left (a level-up can
  unlock another kind). Meals (`sv_`) aren't included.
- **"N left" for make-all** (`skills/192-s200-make-all-count.js`): the outermost smithAct/makeGood/makeBuild work out how many the
  materials allow when `all`; the wrapped `sqDo` keeps it as `SQDO.tot` and 109 shows `min(n, tot-done)` (display only).
- **Jewelry make-all** (086, edited in place): `data-jw="all"` → `jwMake(k,true)` = `sqDo('craft',jwCan(j),...)` and `SQDO.tot` for 109's "N left".
- **Skill trees list every item** (`skills/214-s222-tree-unlocks-from-gear.js`, `window.SQTREEAUTO`): the outermost `treeGains(sk,l)` appends
  generated lines: wear/use requirements of every `EQ` item (library `gear.<k>.rq` first, then `e.tt` = Defence 50, 111a2's `defReq`, `e.req`)
  and making levels from SM (Smithing), GOODS/REC/BREC (Crafting), COOKS (Cooking). Skipped when the level's own text already names the item
  (or "<first word> armor"). Rebuilt on `SQA.onApply` and when those lists change size. A new requirement check elsewhere should be added to `reqOf`.
- **Meteorite gear** (`items/216-s224-meteorite-gear.js`, `window.SQMETGEAR`): all level 75 (`rq2` {s,l}, read first by 214's `reqOf`).
  Armor `eq_mhelm9/eq_mbody9/eq_mlegs9` held as armor tier 5 with `MT` flags (save `mta`, KNOWN49), like 200's turtle armor: +5% block
  a piece, 2 pieces +5%, 3 another +5% and blockCap +8%; look = gearCH `mtk` bits → kitLook recolour. Tools `eq_pick9/eq_axe9` = tier 9
  (TIER_N/TCOL/TIT[9]). Bow `eq_bow6` (tier 6, +3 dmg, +30 range). Wand `eq_wmeteor`, element `meteor` (`WSP.meteor`, +6 dmg): the
  outermost `drawSpells` draws meteor spells as rocks (their `sc` is hidden from the inner drawer for the call), 40% splash in
  `spellHit`; ult METEOR FALL in the outermost `castUlt` when 159's `SQULT.chosen()` is the wand (`FALLS`, drawn in drawHUD, damage
  spellDmg x3 within 48 px on impact; peers via fx `mf`). 159's `WN` names void/meteor ults. Meteorite arrows `marrow` (FREC, 25 per
  bar + 2 void logs): the outermost `shoot`/`shootAim` lend them to `inv.iarrow` for the call (`LEND` adds +2 in `arrowDmg`) and take
  back what was used; projectiles get `met:1`. 214 also lists SQTIER trees/ores, SQBOUL boulders and meteor cores/veins on the
  Woodcutting/Mining trees.
- **Brewing and daggers** (`skills/218-s226-brewing-and-daggers.js`, `window.SQBREW`/`SQDAGGER`): skill 14 = Brewing (`SQBREWSK`, pushed
  onto SKN/AB/SKC/XPS/SKICON like 028's Magic; `PSK`/`pTree` tree, perks `br_long/wide/twice/thrift/venom/spark/quick/heal`, read with
  `PK(id)` = 036's `perk`). Cauldron = 022 station `cauldron` (STNS/BREC/BK), the outermost `stationHTML`/`stationAct` (actions `cw_<pot>`/
  `cwa_<pot>`: **station actions starting with `b` are taken as shop buys by 107**), timed with `sqDo('craft')`. Art drawn in the outermost
  `drawStation` unless a Props look `p:cauldron` exists. Potions `pot_poison/napalm/zap` are `COAT` potions (not FOODS; USE coats).
  Daggers `idag/sdag/mdag/adag/stdag/metdag` (stdag = Starsteel, tier 5, `mc` = its own anvil materials) are EQ kind `dagger` (028's iconURL draws EQ items as `iconURL(EQ[k].ic)`: an `ic` equal to the item's own key recursed forever and broke every screen showing one, so idag/sdag use `ic:'dagger'`), slot `off` (DAG, save `dag`), +tier in `meleeFlat`. Potion pin `dpin`
  (bag button `data-dpin`). 159's `avail()` also lists `window.SQULTX` entries ({k,n,ok,from,run}); the outermost `castUlt` runs the
  dagger ult (cooldown `DCD`, 20 s / 12 with br_quick). Helpful potions are drunk and shared with fx `dp` {p,to (uid list),x,y}:
  receivers check party/friend + distance and drink without using their own. Coats apply on hp drops during the outermost `attack`.
  While a brew job runs (`SQDO.brew` = potion, `BREWAT` = the tile in front when it started) that cauldron is drawn boiling in the
  potion's colour (`PCOL`/`palOf`), and 114's `localAct` returns 0 for `SQDO.brew` (no crafting saw). HUD chips (coat time, dagger ULT) are added in the outermost `hudLayout`. Flames on every burning monster in the outermost `pS`.
  **Stabs** (`window.SQSTAB`, end of 218): the off-hand button (140's `down` → `SQDAGGER.stab()`, X; right-click capture on `cv`; outermost
  `shootAim` for R1; 082's touch button shows STAB) runs the outermost `attack` with `TL.sword` 0 on its own 0.28 s clock; 202 skips its
  sword gap while `window.SQSTABNOW` is set. The outermost `pP` answers `occ('main')` with the dagger and sets `SLEDGE` false while a stab shows (123 draws it; the sledge won
  otherwise), and the stab's attack also runs with `SLEDGE` false. Peers: 064's `sw` event takes `w` from `window.SQSWINGW()` when set
  (stabs send 20 + dagger tier); 218's outermost `SQSWING` draws that dagger's icon jabbing for `t` 20-29.
- **Campfire logs and feeding** (`skills/220-s228-firemaking-logs.js`, `window.SQFIRELOGS`, `ptab` 50): tiers `T` (wood, oak 15, willow 30, maple 45,
  yew 60, void 75: per-log XP `pl`, life multiplier `m`, feed seconds `fs`). The outermost `fire` opens the CAMPFIRE picker only when there's a choice
  (a tier log you can burn, or your own fire next to you); plain wood with nothing near builds as before (`SQFIREDIRECT` skips the picker).
  A tier build lends 3 wood to the game's own fire() (timed by 109) and `PEND` waits in the outermost `upd`: the new fire gets `lg`, life x`m`,
  extra XP; no new fire and no job running = wood taken back, logs returned. Feeding: 1 log, +`fs` s (cap 30 min), `pl` XP, `lg` raised.
  Extra/feed XP is added with `window.SQFIREXTRA` set, which 120/143/129 check so it doesn't count as another fire lit. `lg` is kept in
  saved fires (061 snap, 006 load) and shared fires (061 FIRE sync, clamped 0-5); the outermost `pF` draws it in `PAL` colours unless a
  `p:campfire` look exists. Skill tree lines via the outermost `treeGains`.
- **Feeding other players' fires** (Nov 20): 220's `myFire()` also finds shared fires (`_rp`, owner in `_o`); feeding one calls 061's
  `window.SQFIRETAKE(p)`: the proxy is dropped (and that owner's copy near there ignored for 30 s via `FIRE.taken`), a fire of your own
  takes its place (life, `lg`) with `tk` = the old owner, shared with `tk` for 20 s; the old owner's 061 removes its own fire near a
  shared fire whose `tk` is them. So the fire survives its lighter logging out. Check 44.
- **Sunken treasure and Davy** (`world/271-s279-sunken-treasure.js`, `window.SQTREASURE`, Nov 23, Jace, check 95): a step around the outermost
  `catchFish` (109's, so at the bite) rolls once per bite: 1/100,000 Davy's skeleton (only if `pet_np_newpet` exists; else a chest), else 1/500 a
  chest, reeled in through `sqDo('reel')` in place of that catch. Chest: gold 60+3L..+5L more, one or two `LOOT` finds (weights; items missing from
  INAME skipped), Fishing XP 2x your best fish, card `#sqtc`, fishing goes on (`resetFish`). Skeleton: scene `CS` (`PH` times, `speed` for tests)
  drawn in an SQHUD.before step (dark overlay, line, skeleton `SKELP`, mist, Davy from `SQA.petLook('np_newpet')` frame a, or a plain ghost) and an
  SQHUD.after step (letterbox, typed speech bubbles); an SQUPD wrap runs each frame with dt 1e-4 and holds you in place; HIT/EAT/TALK wraps do
  nothing; a key/tap after the rattle skips to the swoop. Then `inv.pet_np_newpet++` (bag), a card, chat "★ fished up Davy, the ghost pirate!"
  (not young players), save. Sounds `SFX.ghostwail`/`rattle`. Davy's bag description is filled in when the library's `d` is empty.
  `OPEN` (true since the Nov 23 release; false = random rolls only for developer accounts, `SQDEV()`, and no chat announcement); devs type
  /davy or /treasure (an `mpSend` wrap) to make the next bite the skeleton or a chest.
- **Fishing 70/80/90** (`skills/221-s229-deep-fishing.js`, `window.SQDEEPFISH`): moonfin (70, night: `dark()>.25`), abyssal eel (80, shattered/
  ironcrest), ancient koi (90, anywhere, 6%) through `window.SQFISHX`, which 093b's catch hook checks before the Dev Suite's `SQGFISH`
  (entries may have `ok()`). Raw `k` + cooked `c<k>`, COOKS/FOODS/icons/tree lines. Not in 200's turtle `RAW` (fixed by the rules).
- **Arrow ladder** (`items/224-s232-arrow-ladder.js`, `window.SQARROWS`): `mitharrow` (Archery 40) and `adarrow` (55), 15 a fletch; damage over
  plain arrows iron +1, mithril +2, adamant +3, meteorite +4 (216's LEND bonus is 3). The outermost shoot/shootAim lend the best special
  arrows to `inv.iarrow` for the call (meteorite left to 216's own lend) with `BON` added in `arrowDmg`; `bowTarget` counts them; shots get
  `p.ah` (head colour, 021's drawProj). 021's fletch/equipment lines and 010's arrow chip list every arrow kind: a new arrow goes there too.
- **Vessa's potion stall** (096, edited in place): NPC role `potions` at Emberwatch with an `afstall` item; `POTAF` (`window.SQPOTAF`) =
  potions she sells; she buys any of them for `potBuy(k)` = 1.5x SELLP, always below her own price (data-af `p<i>` buy, `q<key>` sell).
- **Campfire colours per log** (220 `PAL`/`GLOW`/`STICK`): flames oak gold, willow blue, maple crimson, yew green, void purple. 001's night glow
  takes each fire's colour from `window.SQFIREGLOW(f)` and only merges fires of the same colour; 114's `drawFire` (lighting) colours the sticks,
  base log and ember from `SQFIRELOGS.lighting()` (the pending tier build, else plain wood). Peers lighting a fire are drawn with plain wood.
- **Weekly event** (`ui/143-s148-weekly-event.js`, `window.SQWEEK`): week = `floor((day-4)/7)` (Monday 00:00 UTC), event `EV[week % 7]`;
  counting like 120's daily challenges (items with that skill's XP in the frame, `xpc` = XP gains of 200 or less, kills).
  `wev/<week>/t` total (only up, +500 a write at most) and `wev/<week>/p/<uid>` {n,c}; sent every 10 s. Tiers at 1/3, 2/3, 1 of
  `goal`, paid once each (`got`) if your count is at least `mins` (2%); last week's tiers paid at the turn. Only shown as a card in the
  quest log under the daily box (no HUD element). Saved as `wev` {w,c,got,q}. Rules: `wev` (publish them).
- **Daily challenges** (`ui/120-s125-daily-challenges.js`, `window.SQDAILY`): three tasks per real day (device date), picked
  from `T` by a hash of the date, skipping ones the character can't do yet (`r`), target scaled by skill level. Items count
  when they arrive in a frame where that task's skill gained XP (outermost `addXp` marks it; positive `inv` deltas in `upd`),
  `xpc` tasks count XP gains, `kill` uses the game's `kills` counter. Paid at once (gold + XP); all three = streak bonus.
  Saved as `dly` {d,q:[{t,n,p,c}],s,l}; shown at the top of the quest log (below the guide box). Separate from the
  townsfolk "daily jobs" in 020.
- **Quest tracker** (102): `TRK==='none'` = nothing tracked (stored in localStorage `sq_trk`): no quest box (010's old box
  checks `SQTRKOFF()` too), tapping that HUD spot doesn't open the log, and new quests don't grab the tracker. The main
  quest of type `village` gets its step and arrow from the first unfinished village line (`villNext`).
- **Getting started guide** (`ui/115-s117-getting-started.js`): 8 steps for new characters, shown through the quest
  tracker (102's `refresh` asks `SQGUIDE()` first), with hints, glowing buttons (`.sqglow`) and small rewards. Saved as `gd`
  (99 = done or skipped); a save without `gd`, or a game started without a save, is judged once play starts. Tapping the
  quest box opens the quest log (with "Skip the guide").
- **Shared farm soil** (077, in the MP block, edited in place; Nov 28, check 141): Hollow's plots are `farm/<area>/<x_y>` {c,g,t,w,e} (Hollow's
  area is `hollow2`). `c` is the crop's item key, up to 40 letters (rules `c < 41`; Dev Suite crops from `gather.crops` are `it_...` keys,
  registered by 176 into `CROPS`/`SEED2CROP`). `sfCrop(c)` (`window.SQSFCROP`) maps a stored name to a crop, including names cut to 10
  letters before Nov 28. A new field on a plot needs the rules and `sfClean`.
- **Farming seeds** (`skills/152-s158-farming-seeds.js`, `SQSEEDS(L)`): 016's harvest asks it for the seed count: 45% + 0.5%/level
  (cap 95%), second seed 5% per 10 levels (max 45%); perks (third choices, like 087's) `fm_pouch` (20, +15%), `fm_twin` (40,
  each seed 25% ×2), `fm_heir` (70, at least one). `TREES[11].step` lists the seed numbers. 038's `fm_seed` still adds its own.
- **Gluttony, bonus-item XP, background tab** (`skills/244-s252-gluttony-bonus-xp-background.js`, `SQIDEAS252`, Nov 20): Cooking 99 auto-eats
  (SQEATPICK.eat, respects SQEATCD) at 3 hearts or less, Options toggle `sq_glut`. 038's `gBoost` and 039's `prodBoost` are wrapped: bonus units
  get XP (gBoost: the last addXp of that skill within 1.5 s / base units; prodBoost: o.xp/o.n). A Worker ticks every 200 ms; while
  `document.hidden` the game runs `upd` (no draw) in 50 ms steps. Magic (202/036): mana regen boost `SQMREG()` x1 at Magic 1 to x3 at 25;
  Mana Shield is Mana Barrier (once every 30 s, `SQMSH`). Check 32.
- **Drop Cards** (`items/253-s261-drop-cards.js`, `window.SQDROPCARD`, Nov 20): 43 collectible cards for the coming Drop Card game (rules draft: the
  "Drop Card: Rules Draft" doc). `CARDS` rows = [key, name, group, stats, Jace's Content item key | [palette, 14x14 grid on his template]];
  every card is a `dc_<key>` item made here (Jace's first Content cards `it_new_item_5..8` were redrawn/restatted here at his request and
  never drop) (INVK/INAME/SN/SHORT/SELLP/IDESC/EXTRA_BAG, `iconURL` from `SQA.render`, a Dev Suite sprite for the key wins).
  1% (`RATE`) each: monsters through an `SQDROP` after-step (key = `SQPROPS.mkey` without `m:`, so per variant; dungeon bosses by type;
  skips `summon`, `_wb`, `ib`, `_pet`, once per monster `_dc`), world bosses through 071's `wbLoot` hook `window.SQWBWON` (fighters who
  claimed loot), island and guild bosses through 100's `ibReward` hook `window.SQIBWON` (`gt_`/`gu_` arena ids = Void Treant / Giant Turtle),
  trees through an `SQHIT` wrap (a swing that raised wood/oaklog/willowlog/maplelog/yewlog). Frame colours: gold monsters/trees, red world,
  purple dungeon, blue island, green guild. `SQDROPCARDALWAYS` forces the roll (check 48).
- **Card Binder, Drop Card for Dummies, pet/potion/forage cards** (`items/254-s262-drop-card-binder.js`, `window.SQBINDER`, Nov 20): `dc_binder`
  (given with the first card, the guide, or any `D.give`) replaces every card in the bag grid (the outermost `bagGridHTML` builds the bag with card
  counts set to 0 for that call, so trade/market/chest lists still show cards) and has OPEN; `dc_guide` (GEN, 1 gold) has READ. Panel
  `BTAB=52`: Collection (all cards, silhouettes for unfound, filters), Decks (3; 20-60 cards (`DMIN`/`DMAX`, Nov 21), max 2 copies, 1 per boss, trees unlimited, 4+ trees,
  1 pet card as Companion; `problems(d)`), Guide (`GP` pages). All controls are `<button>`s (023's navItems). Save `dcd` {a, d:[{n,c,pet}]}.
  Pet cards `pc_<pet item>`: 104's release calls `window.SQPETREL` (always gives the card); registered for every `EQ` pet now, on
  `SQA.onApply`, and for `pc_` keys in a save (`SQLOAD.before`); picture = the pet's icon on a teal card (async, cached). Potion cards: 218's
  `brewOne` calls `window.SQBREWED`; forage cards: an `SQHIT` wrap on berry/shroom/nuts/cfruit gains. Check 49 (controller + phone width).
- **Starter Deck and bad-luck protection** (Nov 20): 254's `giveStarter()` (first Drop Card for Dummies) gives 20 bound cards (`SDECK`: 6 Tree,
  2 Oak, 2 each Slime/Moss slime/Wolf/Skeleton/Bat/Healing potion) kept in `STARTER` (save `dcs` {g,c}), never in `inv`, so they can't be traded,
  sold or stored; `owned(k)` = inv + starter is what the binder and deck rules use; Deck 1 is filled (named "Starter Deck") if empty.
  253's `roll()` counts misses (`PITY`, save `dcp`): the 200th miss in a row (`PITYN`) gives the card; `rawRoll()` is the plain 1%.
- **Found-card moment, shiny cards, achievements** (`items/256-s264-card-found.js`, `window.SQCARDFOUND`; shiny in 253): 253's `give` picks shiny
  1 in `SHINY` (50; `SQSHINYALWAYS` forces it) = item `<key>_sh` (the whole card in inverted colours via `shinySpr`; a Sprites-tab card is inverted from its picture by `invertURL`, 10x sell value, counts as the card in
  decks: 254's `owned`) and calls `window.SQCARDGOT` hooks {ck,key,shiny,card,first,why}. 256 flips the card up (#sqdcf, 2.2 s, 3.5 s for boss/shiny,
  queued; click, any key or controller button dismisses), announces boss/shiny cards with your own chat line ("★ found a Drop Card: X!", not for
  young players) and adds 8 achievements (group "Drop Card", earned cards only). Check 50.
- **Dev Suite > Cards** (`dev/257-s265-cards-tab.js`): library `cards.<card key>` {n,d,g,r,src}; 253's `applyLib` (SQA.onApply) changes cards or adds
  `cu_*` cards that take over `src`'s drop (`SRC`), per-card rate `r` (`rateOf`, used by `roll(ck)`); raising a rate above the published one needs
  a second click. Art: Sprites tab by item key. Check 51. Nov 22: its list ends with "Pet cards": power (PTXT), summon cost, HP, ATK per
  pet → `draft/petcards/<pet item>` {p,c,h,a}; Dev Suite > New pets shows each new pet's card with "Change its card" (`SQCARDSTAB.pickPet`). Check 88.
- **Ace the Card Sharp** (`world/258-s266-card-sharp.js`, `window.SQCARDSHARP`): NPC kind `cardsharp` behind a card table at VX+8,VY+1 (BS),
  shop panel on ptab 2: buy the guide (GEN's entry, so the Starter Deck too), guide, binder, match (coming soon). Check 52.
- **Card frames** (`items/260-s268-card-frames.js`, `window.SQCARDFRAME`): furniture `cardframe` (BREC wood 4 + ibar 1, req 8; Marlo's via
  LUX.EMP.FURN2), drawn by the outermost `drawPiece`; HIT at home opens panel `FTAB=53`; save `dcf` {"<house id>:<tile>": item key}; the outermost
  `pickFurn` gives the card back. Visitors see the card (061/067 rows carry it, check 81). Since Nov 22 a 3 s sweep gives back any card
  whose home is gone (packed house, guild island left...): keys are `<house id>:<tile>`, yards `<house id>~y:<tile>`; homes the bank holds
  (267's `SQHTAX.heldIds()`) still count; `READY` is off between newGame's steps. Check 82.
- **Drop Card matches** (`items/261-s269-drop-card-engine.js` `window.SQDCE` = the rules; `items/262-s270-drop-card-matches.js` `window.SQDCM` =
  Ace and the table): `create({seed,decks,pets,names})`, `apply(s,side,move)` returns '' or why not (moves plant/chop/play/atk/end; targets
  'h0'/'h1' or minion uids), `options(s,side)`; seeded `rnd` so the same moves replay the same match (for player vs player later). Boss powers
  `POW`, spells `SPELL`, Companions `COMP` as in the rules doc; the Demon = "Last word: 3 damage to the enemy hero". 262: Ace's levels `LV`
  (decks, gold 50/150/400, a tenth after the first win of the day: save `dcw`), `aceMove` (Easy: one card a turn, random attacks, sometimes
  stops early), the #sqdcm table (Nov 20 polish: wood/felt, hero busts drawn by `cP` into an 80x80 crop, Groves from `hdSprites()` trees (083's recoloured oak/willow/maple/yew) and a drawn stump, Jace's card art via `iconURL`; tapping any card opens `M.zoom` = `{t:'hand'|'mon'|'tree'|'pet',v}`, the close-up `.dcm-zoom` (data-dcm `unzoom`, `play`, `attack`, `chop:j`); `E.chopPlan` marks the trees a hand card would chop; `playFx` turns `s.fx` into lunges, damage numbers, puffs; buttons only; SQNAVROOT returns the close-up when open, else the table; ○/Esc go back), `SQDCMFAST` skips Ace's 0.7 s pauses
  (checks). Simulated with the starter deck: a good player beats Easy ~65%, Normal ~45%, Hard ~10%. Achievement `dc_win`. Check 54.
- **Tree cards by the tree hit** (`items/253`, Nov 21): 253's SQHIT step reads the object in front before the swing (`frontO`, like 122's) and `window.SQTREECARD(o)` names its card: oak/willow/maple/yew/pine by `o.t`, `o.v` 'dead' = Dead tree, 'dark' = Void tree (199 swaps its logs for `voidlog`), `cactus` = Cactus fruit (only when no fruit came out; 254 rolls it when fruit does), else the log that went up. Cards Pine, Dead tree (1 Mana) and Void tree (6 Mana). 254's `openBinder` clears a peek unless 259's `peek` opened it.
- **Drop Card rules, Nov 21 (Jace)**: heroes 30 HP (`SQDCE.HERO`; Gold golem +3), Grove = 6 trees (`MAXT`, any Mana; was 10 Mana), decks 20-60 (254's `DMIN`/`DMAX`; trees up to 60). Ace's heal thresholds follow `E.HERO`.
- **Binder = the bag's CARDS tab** (254, Nov 21, Jace): `bagTabs()` puts ITEMS / CARDS (data-dcb `bag` / `open`) above the bag (ptab 4) and the binder panel (titled BAG); the `dc_binder` item is no longer given and is set to 0 on load (key kept). `window.SQKEEPFALL(k)` (cards, pet cards, old binder): 063's `grvFall` leaves them out of graves and 254's `reset` step keeps them through the wipe.
- **Pet cards in decks** (Nov 22, Jace; 261/254/262/263, check 88): pet cards are ordinary deck cards (max 2 each; a deck's old `pet`
  Companion is moved into `c` on load, `pet` is always null now). 261's `card('pc_<pet>')` = {kind:'pet', comp, cost, hp, atk}: `comp` from
  `COMP` (pet id) or `friendly`, stats from `PSTAT[comp]` (cost 1-4 by strength), both overridable per pet by library `petcards.<pet item>`
  {p,c,h,a} (`OV`, Dev Suite > Cards). Summoned pets live in `P.board` with `pet:true` (beside the hero on screen, `MAXP`=3, not counted in
  `MAXB` = `mons(P)`), so attacks, Guard, spells and random effects treat them like monsters. Powers count live, unsilenced pets
  (`has(P,comp)`, stacking); start-of-match powers became arrival effects (`summonPet`); once-only powers use the pet's `cf.used`. Texts:
  `PTXT`, card text `SQPETDESC(pk)` ("Pet card · Cost N · H HP A ATK. power") → IDESC (254's regPet; 261 refreshes on apply). Also fixed:
  `isWolf` read `m.id` (never set on the table) so wolf powers never fired; 254's deck loader clamped every count to 2 (trees too), and
  repairs a Starter Deck that came back under 20. Mithril wall (`gmith`) counts any Guard (`isGuard`: Iron skin's `m.guard` or a Guard boss), on arrival, on play and when Iron skin is cast (not twice). PvP rules version `r6` (263); `badDeck` accepts any `pc_` key. Ace: Normal +Dog, Hard
  +Wolf +Imp. Wiki and guide pages say "Pet cards".
- **Dragging cards** (`ui/268-s276-drop-card-drag.js`, `window.SQDCDRAG`, Nov 22, check 88): pointer events on 262's `#sqdcm`; a press
  that moves 10+ px drags (else 262's click opens the close-up). Hand: ghost card (`.dcm-ghost`), your board lit (`.dcm-dropme`),
  targeted spells use 262's `M.aim`; drop above the hand plays, on a glowing target casts. Board: arrow (`.dcm-arrow`) from your
  monster/pet, drop on a target attacks. The pointer is captured by `#sqdcm` itself (262 only redraws its inside); the click after a
  drag is swallowed until the next press. Styles live in 262's stylesheet. Ace's speech bubble no longer blocks taps (`pointer-events:none`).
- **Duplicate pets** (Nov 21): 093's `givePet` (`SQGIVEPET`) and 085's `LUX.giveImp` put another `pet_<k>` in the bag when you already have that pet (in the bag or out); only a pet you don't have is equipped. Check 57.
- **Blacksmith's bench and cores** (`items/272-s280-blacksmiths-bench.js`, `window.SQSMITHBENCH`, Nov 23, check 97): step 1 of the
  smithing overhaul (plan: Jace's "SQ Blacksmith's Bench" sheet, Future tab). The bench (`smithbench`) is a 022 station (STNS/BREC/BK,
  Iron bar 3 / Stone 4 / Wood 10, Crafting 12, 90 XP) in 033's `STCH`, so it uses the house's chests. Cores (`core_briar`/`ember`/`frost`/
  `silver`/`void`): 100 of 100's `ibs_<island>` shards -> 1 core, 1,000 Smithing XP, Smithing 40/50/60/60/70, timed through 109's
  `sqDo('smith')` (5 s a core, `SQDO.core` marks the job so the bench at `WORKAT` throws sparks). Sell price = 100 x the shard's (no new
  gold). Button actions are `smc_`/`smca_`: 107's daily shop stock tags every `b...` button on a ptab-2 screen (stations included) as a
  shop item. Tree lines via a `treeGains` wrap; wiki recipes via 075's new `window.SQWKREC` hook (075's `wkRecipes` is local). A Props
  look `p:smithbench` replaces the drawn bench. Coming next: upgrades (step 2), durability and repairs (step 3).
- **Arrows and bows are smithed** (`items/273-s281-smithing-recipe-moves.js`, `window.SQRECMOVE`, Nov 23, check 97): every arrow and bow in
  021's FREC moves to SM (anvil, Smithing, same level/materials/XP); arrows carry `q` (10/15/25) and `pl` (plural), read by 007's
  `smithAct` and 039's bonus items (a bonus is a whole batch). The bows are bag items (`eq_bow1`/`eq_bow2`) now. The ranger set moves to
  GOODS (Crafting, same levels). FREC ends up empty; 021's `fletchHTML` then says where things went. 004's REC no longer has tier-3 axes
  and pickaxes (iron ones only from the anvil, 133's `eq_axe3`/`eq_pick3`). 022's `smithRows` uses `matN` for material names.
- **Upgrades at the Blacksmith's bench** (`items/274-s282-bench-upgrades.js`, `window.SQUPGRADE`, Nov 23, check 98): step 2. `UP` (rebuilt on
  every library apply) = every upgradable base: SM (Smithing), GOODS (Crafting), REC's iron sword, Brann's steel sword (25/300), and
  `BOSS` (no recipe; cores, levels 70/80/90, XP base 1000). Not: starter gear, Crystal blade, Bone bow, tools, jewelry. Copies rule:
  10 of level L-1 -> 1 of L at make level + 10L, XP x2/x10/x50; the worn piece counts (bag first; if it's used, the result is worn).
  Upgraded copies are items `u<L>_<base>` (INAME/SELLP/INVK/EXTRA_BAG; EQ entries are **non-enumerable** copies so gear lists and
  214's tree don't grow; 129's collection log skips `^u[123]_`). Worn, they're the base (tiers, occ, looks, rules) and `UPS[slot]`
  = {b,l,n} keeps the level: the outermost `equipItem`/`unequipSlot` and a SQSETSLOT wrap put the right copy back in the bag; a
  per-frame `reconcile` (skipped while chests are merged) catches other paths by watching the base's bag count. Saved as `s.upe`
  (KNOWN49), copies of library gear that haven't loaded yet wait in `PENDV`. Effects: `meleeFlat`/`arrowDmg`/`spellDmg` +5%/level
  (fraction = chance of +1), daggers +1/+2 at +2/+3, `gSpeed(1|2)` +.05/level, `blockBonus` and `blockCap` +.01/level/piece, ranger
  pieces `bowRange` +5%; `window.SQPVDMG` sets NOUPG (PvP ignores them; PvP block is capped at 25% anyway). Icons get a gold level
  badge (`eqIcon`/SQICON, drawn async then `rPn()`). The equipment screen shows the worn level and lists upgraded copies.
  Nov 23 fixes: 028's `equipItem`/`unequipSlot` save on the spot, and that save's `reconcile` put the old +L back halfway through a
  swap, then the wrapper did it again (a plain copy became a +L). While a gear wrapper runs, `window.SQGEARBUSY` > 0 makes
  `reconcile` (and 275's `sync`) wait; the wrapper saves again when it's done. Upgraded copies stay with you when you fall
  (`SQKEEPFALL` while dead + a reset step), like EQK gear.
- **Upgrade levels and durability** (274 + 275 edited in place, Nov 24, Jace; check 110): `eff(b,L)` = 274's effect (`eff0`) + `durT(L)`
  ("lasts 10 times as long" / 100 / "never wears out"). Every upgradable base's IDESC ends with `upLine(b)` (+1/+2/+3 levels, or cores):
  `wrapD` puts a getter over whatever was there (084's stats getter), `RAWD[b]()` reads it without the line (upgraded copies use it, plus
  `nextT(b,L)`), the setter strips the line (Dev Suite saves what it shows). **Code that replaces IDESC[b] with `defineProperty` must call
  `SQUPGRADE.rewrap(b)`** (278's `setDesc` does). Bench rows always show the level; 274's equipHTML shows `upLine` for a plain worn piece
  and `nextT` for an upgraded one. 275: `maxD` = base x 10^L, 0 for a +3 (`NEVER`, like the hoe, so it's never in `WS`); used-copy keys
  take up to 7 digits (`w1200000_u2_eq_bow6`; 278's/129's copy filters use `\d+`), `s.dur` up to 1e7. Saves without `s.durv` (2) are
  migrated in 275's `SQLOAD.before`: used +1/+2 keys and `s.dur` numbers x 10^L / (1 + .1L), used +3 keys become plain `u3_` (merged
  counts; renames applied after the walk; in JSON strings only +1/+2). `plain3()` (every 2 s, not while chests are merged) turns any used
  +3 reaching the bag into a plain +3. Used copies that come from the database later (guild bank, trades) aren't scaled.
- **Durability and repairs** (`items/275-s283-durability-repairs.js`, `window.SQREPAIR`, Nov 23, check 99): step 3. `TIER` (by key;
  library gear falls back to its `base`, unknown gear 1,000) x `KMUL` (bows 2, wands 1.5; tuning from the sheet's estimates) x (1 + .1 x upgrade level),
  the rod 2,000; slots main/off/helm/body/legs/axe/pick/rod
  (hoe and can never wear). `WS[slot]` = {k (full key, with 274's level), d, n}. Wear 1: SQHIT wrap (any `en` hp drop or new `DMGS`;
  `SQSTABNOW` = the dagger, else the sword and a dagger in the off-hand), the outermost `shootAim` (new own arrow or spell = bow/wand),
  `hurt` jumping up in a SQUPD step (each armour piece loses `ARMW` = 5, blocked or not), SQADDXP after (Woodcutting/Mining/Fishing XP up to 3,000 =
  axe/pick/rod). A used piece taken off becomes the bag item `w<d>_<full key>` (e.g. `w1200_u1_eq_sword7`): the number is in the key,
  so chests, trades, saves and graves keep it exactly; registered lazily by `wreg` (non-enumerable INAME/SN/SHORT/IDESC getters and EQ
  copy, SELLP 0 so shops and the market don't take them, INVK/EXTRA_BAG) from 108's `sqBookReg` (trades, graves, market), a
  `SQLOAD.before` deep scan of the save (chests, yards, island homes, JSON strings too) and when made; zero counts aren't saved.
  `equipItem`/`unequipSlot` wrappers (count-based, like 274) and a per-frame `sync` (watches the bag count) turn the piece that came off
  into its used copy; equipping a `w...` key lends it as its full key and restores `d`. At 0 the piece comes off (`unequipSlot`, next
  frame) and a `w0_` copy can't be equipped; warnings at 20% and 0. Saved as `s.dur` = {slot:[key,d]} (KNOWN49), waiting in `PWS`
  until that key is worn again (library gear). Used copies stay with you when you fall. Repairs (`rinfo`/`cost`/`repair`, rows in
  272's bench screen, `smr|<id>` / `smra|` / `smrall`, id `@slot` or the w-key, timed with `sqDo`): level = make level + 5 in the
  recipe's skill (SM/GOODS/REC, Brann's sword, `FALLBACK` for library gear without a recipe); cost = half the recipe's main material
  (first bar or turtle fragment, else the biggest count that isn't wood, logs or gems) x the share worn, XP = half the craft XP x the
  share. Bars and `turtfrag` split into shards (`shd_<bar>`, items; shards are used first, a bar breaks into 10 when needed); 10 fuse
  back at a furnace (`sdf_` / `sdfa_`). `SPECIAL`: Crystal blade 2 steel bars, Bone bow 20 bones (full repair). Boss gear (274's
  `BOSS`): 10 `ibs_<island>` sigil shards at level 50. `NOREP` (leather set, wizard set, shop wands): can't be repaired.
  The equipment screen shows a bar on every slot, the numbers on the tapped one and used copies in the Equip list; used copies' icons
  get a durability bar (worn-out ones are greyed with a red bar), and their names start with the state ("Used adamant sword (62%)",
  "Worn-out iron axe") so a cut-off bag label still tells them from the new stack (Aztu, Nov 23). Fishing rods (004's Craft tab, check 101) are always listed: with a rod in hand the new one goes in the bag
  as a spare (`craft` puts `eq_rod` in `inv` instead of setting `TL.rod`). 129's collection log skips `^u[123]_|^w\d+_` keys (also in saved logs).
  Nov 26 (Kevin): the frame step ends fishing (`FISH=null`, a `reel` job too) when no rod is in hand, so a cast line stops when the
  worn-out rod comes off (check 131); `pay` returns the bars it broke and the repair message says how many shards are left (check 132).
- **XP and time per material** (`skills/276-s284-material-xp.js`, `window.SQMATXP`, Jace Nov 24; checks 105, 106): every furnace and
  anvil recipe in `SM` (the game's, Content `r_` smith/smelt recipes, new gear made at the anvil) gets `xp` = Σ count × the material's
  XP and `_mt` = Σ count × its seconds, strictly proportional (no minimum, maximum or rounding). Values: `DEF` (the "Material XP" tab
  of the SQ Blacksmith's Bench sheet) with the library's `balance.mat` {key:{x,t}} on top (Dev Suite > Balance > Material XP; a key not
  in `DEF` needs both). Covered recipes get `_mx=1` (163 skips them, 183 shows their XP read-only) and keep their own XP in `_xp0`;
  a recipe with a material that has no values keeps its own XP and 109's flat 2.6 s / 2.4 s (the Ancient helmet: an adamant helmet
  and coins). Time: the outermost `smithAct` remembers its recipe and the outermost `sqDo` scales the new job's `d` by `_mt / 2.6`
  (or 2.4), so 039's level/perk speed-up still divides it (205 wraps the job's fn, so a new job is told by a new `SQDO` object).
  Station rows (007 `forgeHTML`, 022 `smithRows`) show `SQMATXP.tag(r)` ("1.4 s · 340 xp", time at your level). Upgrades (274
  `SQUPGRADE.reg` is rerun) and repairs (275) take their XP from the recipe, so they follow. Perks that save a bar or make a bonus item
  never change XP (039's `prodBoost`), so bonus items give no XP.
- **Tree toughness and void trees** (`skills/277-s285-tree-toughness.js`, `window.SQCHOP`, Jace Nov 24; check 107): an axe has a
  chopping power by tier (`POW`: wooden 1, stone 1.25, iron 1.5, steel 1.75, mithril 2.25, adamant 2.5, meteorite 3) and a tree a
  toughness (`TOUGH`: tree/pine 3, oak 9, willow 16, maple 28, yew 42; Dev Suite trees use their hp; void 66). It falls after
  ceil(toughness / power) swings. Chopping swings are 0.6 s at Woodcutting 1 (`CHOPSW`): the HIT wrap multiplies the swing the chop
  site set (0.25 s with level/perk/upgrade speed-ups) by 2.4 whenever `dmg` ran for a tree, and stretches the chop animation
  (`ACTN.dur`, at most 0.5 s). Other swings stay 0.25 s. (First release that day: toughness 8-175, void 320, 0.25 s swings.) The chop sites
  (004 Hollow trees, 014 pines, 050 island trees, 083 tiers and Dev Suite trees) take `SQCHOP.dmg(o)` = power × OHP / toughness
  (+1e-9) off, so objects keep their old hit points (obj, island items, regrowth and the "stays standing" perks are untouched).
  Cacti, houses and building pieces keep 1 + tier. Void trees (`o.v 'dark'` on an island: Shattered Expanse, guild void saplings,
  also dark oaks/willows there) need Woodcutting 75 and an adamant axe (a HIT wrap refuses first) and give 400 XP a tree in all
  (199 adds `SQCHOP.voidXp(o)` = 400 minus what the plain tree gave). A dark tree on Hollow is still a plain tree. Numbers come
  from the "Trees" tab of the SQ Blacksmith's Bench sheet; the Woodcutting tree lists void trees at 75 and the wiki says so.
  **Superseded the same evening by 287 below**: toughness tree/pine 2, oak 5, willow 10, maple 17, yew 24, void 39 (Dev Suite trees
  0.6 x hp), no `CHOPSW` (287 sets the chop's swing), `dmg()` records `SQCHOP.last={o,hp0,max}` for 287.
  **Nov 29 rebalance** (Jace: "players would always be incentivized to use the best axes and cut the highest tier of trees that they
  can"; checks 107, 112): XP per point of toughness used to fall as trees got better (tree 12.5, oak 12, willow 10, maple 9.4, yew 10.4,
  void 10.3) and chops rounded up, so e.g. oaks with an adamant axe beat yews and void trees, and a mithril axe felled a plain tree in 1 chop
  (beating willow/maple/yew). Toughness is now tree/pine 3, oak 6, willow 9.5, maple 14, yew 20, void 30 (XP per toughness 8.3, pine 9.3,
  10, 10.5, 11.4, 12.5, 13.3; XP per tree unchanged), 287 makes the felling chop only as long as the wood left (`SQWC.chops`, at least
  `MINPART` 0.25 of a chop; `dmg()` also records `d`, a full chop's damage), and void logs sell for 70 (199, was 30). Oak is 6, not 6.25:
  a 1-chop pine (28 XP) beat a 2.08-chop oak with a meteorite axe. Ashfall's dead trees are these kinds with a dead look, so they follow.
  With every axe, XP and gold per minute now rise with each tree tier, and with every tree they rise with each axe (pine = plain tree
  for gold: both give wood). The calculator (rates per axe/tree) is in the Nov 29 session notes; Dev Suite > Balance > Woodcutting
  shows chops (with the shorter last chop) and seconds per tree.
  The wiki follows: Skills → Woodcutting's training list has an "XP a minute" column (278 sets `a.r`, 075 draws it when a row has one;
  check 108 asserts it rises tree to void), and Guides → Trees and axes reads toughness, chopping power and chop counts from the game.
  Nov 29: Dev Suite > Gear sets an axe's power (`gear.<eq_axeN>.pow`, written into `POW[tier]`; `POW0` keeps the game's) and a pickaxe's
  mining power (`SQMINEP()` in 004/014/050/083 replaces `TL.pick` in what a swing takes off): see "Axes and pickaxes in the Gear tab" in dev-suite.md.
- **Woodcutting quarters and perks** (`skills/279-s287-woodcutting-quarters.js`, `window.SQWC`, Jace Nov 24 evening; check 112):
  every chop takes `WC.base` (1 s) − `WC.step` (0.05) × Quick Chop picks − `WC.lvl` (0.0025) × Woodcutting level (`chopTime(s,L)`;
  later that evening, Jace: 0.2475 s at 99, and the tree lists it at every level); no recovery perk or axe-upgrade speed. The HIT
  step runs around the chop sites: it snapshots every log key (`wood`, `*log`, the tree's item), holds back Woodcutting XP (`SQADDXP`
  wrap, `held` is given back if no tree was chopped), lets the sites run, then puts the logs back and pays the quarters the chop crossed
  (from `SQCHOP.last` hp before/after over OHP): each of the first three quarters `WC.qlog` logs + XP/4, the fall 1..`limit()` logs
  (no plain wood for a tier tree since that evening: 083's old +1 wood is taken back with the rest) + the rest of the XP. `limit()` = `WC.start` (1) + Bigger Haul picks + the worn axe's upgrade
  level (274's `SQUPGRADE.lv('axe')`; axe upgrades say "+L extra log limit"). Picks are counted from `PERKS[1][lv]` 'a'/'b' at 10..90
  (`TREES[1].choices` replaced: `wc_quick` / `wc_haul`, nothing at 99; `TREES[1].step` drops the old speed/extra-log lines). Saves
  without `s.wcv` (2) have `PERKS[1]` cleared to choose again, free. While `SQWC.busy`: 199's void-log swap and 116's treeling stand
  aside (287 calls `SQTREELING.roll(o,log)` once a payout), 038's `gBoost` keeps only the Heartwood roll for Woodcutting. Quarter XP is
  paid with `window.SQNOWEAR` set so 275 wears the axe once a tree (on the fall). Settings: library `balance.wc` =
  {base, step, lvl, qlog, start, t:{tree,pine,oak,willow,maple,yew,void}} from Dev Suite > Balance > Woodcutting (`SQWC.view/setV/changes`;
  `calc()` reads, `apply()` applies on `SQA.onApply` and re-runs 278's axe descriptions). The wiki's chop times use `SQWC.secs(t,axe,picks)`.
  The fall's message spells out the limit (`limTxt()`: "1-2: +1 from your +1 axe").
  Drop Cards (253) still roll once a tree: 253 sits inside this step and sees the chop sites' own fell logs, which only come on the fall.
  Walking (Nov 24, check 116): 001 walks at 35 instead of 55 while `swing>0`; a chop's swing is the whole chop, so 001 now asks
  `window.SQWALKFREE()`: true once the chop's own action (`slowA`, the ACTN `pay()` timed) is 0.25 s in and `swing` still matches it. HIT still waits.
- **The Elder Tree and A Woodcutter's Tale** (`world/292-s300-elder-tree.js` the tree's look, `world/293-s301-woodcutters-tale.js`
  the quest and AFK chopping, `window.SQELDER`, Nov 29, Jace; check 156): 292 draws Briarwood's `{t:'lm',k:'elder'}` (3 x 2 tiles) from a
  pixel buffer, two looks (`canvas('sick'|'well')`, cached): leaf-cluster crown, bearded face, sick = pale, bare twigs, half-shut eyes,
  falling leaves; well = after the quest (`SQELDER.healed()`), golden leaves. `LEAFI` is the name icon (Jace picked the leaf).
  The quest (ptab 55 `ELTAB`, `showScreen('elder')`, TALK at the tree; save `elt` {st 0/1/2, lg/wr/br bit masks}) opens when every
  `QS` name is in `QDONE`: one log of each of `LOGS` (Give logs), water `SICK` roots (items `{t:'eroot',use:'eroot'}` added to the
  island's room by `addRoots` on `SQLOADRG` once the quest is on; any watering can, hand or bag; TALK word from the item's `word`
  getter), beat `BLIGHT` roots on the Shattered Expanse (`rgMake('slime')` turned into type `broot`, held at its spot every frame,
  `_cbs` so 053's cap leaves it, `_solo` so 061 doesn't share it, 110 doubles its 400 health; thorn rings and marked bursts, drawn in
  `SQPS`/`SQPP`). Spots: the nearest open 3 x 3 ground to a landmark (`spotFor`, `R.lms` ids). Quest log/tracker through `SQQEXTRA`.
  AFK chopping: HIT facing the tree (`SQHITWORD` says CHOP, STOP while chopping) starts `AFK`; `rates(L,ax,s)` = the best tree
  (`best`: void via `SQCHOP.VOID`, then `SQTIER` yew/maple/willow/oak, then a plain tree) at `SQWC.chops × chopTime`, logs a tree
  `3 × qlog + (1 + limit)/2`; it pays `LOGF` (5%) of the hands-on logs an hour, each with its share of `XPF` (10%) of the XP, the XP
  first and the log 0.5 s later (`PEND`) so 120/143/129/180/197's "items in a frame with XP" counting never sees it (275 wears the
  axe on that XP). Stops: moving or turning, a fresh HIT (calls under 0.7 s apart or `SQHOLDHIT.held` are a held button), TALK,
  `shootAim`, leaving, building, fishing, death, hunger 0. gearCH `ea` (axe tier, only while chopping) draws it for others (not
  presence `ak`: 061 clamps it to 0-9, and the first version's 10 showed as 9, crafting; check 157);
  gearCH `el` = the leaf over heads (left of the OG crown and the patron flame). Monsters within 110 px of the tree are pushed away.
- **Mining like Woodcutting** (`skills/279b-s302-mining-rebalance.js`, `window.SQMINE`, Dec 1, Jace; check 158): every mining site asks
  `SQMINE.dmg(o)` (004 rocks, 014 iron veins, 050 island rocks/veins, 083 tier ores and dungeon veins, 096 boulders); it returns
  power × hit points / toughness and notes `SQMINE.last` {o,hp0,max,d,k}. The HIT step (in the build right after 279, so 280 still sends
  the real swing time) holds Mining XP (`SQADDXP` wrap), snapshots ore/stone, lets the site run, puts back what the site gave and pays by
  quarters (`pay`): each quarter `qore` ore × the rock count (boulders `boul` = 4) and a quarter of the XP, the break 1..`limit()` ×
  count (`start` + `rv` (2) × Rich Vein + `SQUPGRADE.lv('pick')`). The breaking swing only lasts what was left (MINPART 0.25); swing time
  `mineTime()` = base − step × Quick Pick − lvl × level, and ACTN 'mine' is stretched to it (walking slowed only 0.25 s: `SQWALKFREE`).
  `kind(o)`: rock (stone, XP `X.rock`), ore (iron, `X.ore`), gold/mith/adam (`SQTIER` item and XP, 083: 100/160/250), Dev Suite rock kinds
  (176: 0.6 × hp), boulders `BORE` (4 × their rock; the sledgehammer's `sledge` power 3). Gems: only when a vein breaks, `G[base]`% ×
  (1 + level/99), type by `GEMW[base]` (sapphire/emerald/ruby/diamond), plus +`pros`% per chosen Prospector; 038's `gBoost` stands
  aside for Mining while busy. Ground Slam (113's `smash`) sets `SQMINESLAM` so a hit = `sledge × slam` power; the sledgehammer's old
  one-hit wrap is gone. Pickaxe power `POW` by tier like axes (Gear tab rule `pow` sets it, 111a2's `SQMINEP()` returns it). Perks:
  `mn_quick2` / `mn_rich` every 10 levels, `mn_psap/pemer/pruby/pdiam` third at 20/40/60/80; saves without `mnv` get `PERKS[2]` cleared.
  Dev Suite > Balance > Mining (`balance.mn`: base, step, lvl, qore, start, rv, pros, sledge, boul, slam, t{}, x{}, g{}); wiki: 278's
  "Rocks and pickaxes" guide and Mining XP a minute, 080's boulder guide, pickaxe descriptions (`fixDescs`), 084's power stat line.
  Gems repriced in 035 (sapphire 120, emerald 150, ruby 200); gold ore sells for 21 (083; 20 before, iron earned as much with Rich Veins). Meteor strikes (215) keep their own 0.25 s swings.
- **Deep Veins** (`world/294-s303-deep-veins.js`, `window.SQDEEP`, Dec 1, Jace; check 160, check 30 updated): Mining's Elder Tree. Four mines
  (`DV`): Emberfield Mine (new `dviron`, door near Ashfall's Emberfield, iron, Mining 5, 6 floors, Ashfall's creatures), the Old Ironcrest
  Mine (093's `icmine`, gold, 30, 7), Deepvein Mine (`icmine2`, mithril, 45, 8) and Silverfall Deep (new `dvadam`, door in Ironcrest's
  Silverfall Valley, adamant, 60, 9). The new mines are `SQICV`/`DKIND` entries like 093's (`deep:1`, `at:'dv'` so 093's `icvPlace` skips
  them); their doors are placed by `placeDoors` (SQLOADRG, near `DOOR[k].lm`, a tile-only search so everyone gets the same spot, clearing
  objects in a 7 x 5 patch). 242's `REQ` is flat for them (`{b:lv,s:0}`: every floor needs the ore's level). `buildFloor` is wrapped
  (`shape`): 093's veins are replaced by 10 + 4 x floor veins, the mine's own ore `.35 + .075 x (floor-1)` of them (max .8) and the rest
  lower ores (never a better one); monsters get the mine's `hp` (.7/1/1.2/1.45) and `more` (count .8/1/1/1.15); `hurtP` is wrapped so they
  hit `dmg` (.75/1/1.15/1.3) x (1 + .04 per floor) harder. The last floor has no monsters, veins or chests: the 2 x 2 `dvein` item in 035's
  far chamber (`R.dun.boss`) and a lift up (`dvlift`, `up:1`); floor 1 has a lift down (`byEntrance`: a free cell in the entrance room).
  Standing on the last floor sets the mine's bit in `REACHED` (save `dvr`, always written); the lift down needs it. Lifts are USE (a
  `nearFurn` wrap returns them, word RIDE) or HIT; `goTo` = `dGo(kind, f, 'lift')` and puts you beside that floor's lift. Mining the vein:
  HIT facing it (word MINE, STOP while mining) starts `AFK`, like 301: `rates(kind)` = hands-on seconds a rock (`SQMINE.chops` x
  `mineTime`) and ore a rock (3 quarters + the average break), `XPF` .1 of the XP and `OREF` .05 of the ore an hour; one ore at a time with
  its share of the XP, the ore 0.5 s later (`PEND`) so dailies/weekly/achievements (which count what arrives with Mining XP) and golem pets
  (098 rolls in HIT) don't see it. Needs the ore's pickaxe tier (`pickNeed`), stops on moving/turning, another button (HIT gap 700 ms,
  TALK, a shot), 0 hunger, leaving; EAT keeps it. Others see the swings (gearCH `em` = pickaxe tier, an `SQPEERFX` drawer). Looks: `build(col)`
  paints a faceted boulder (four domes, slopes snapped to facets) with a lode band and crystal clusters in the ore's colours, plus a glow
  layer drawn with 'lighter' on a slow pulse, a radial glow and rising sparks; doors get a glowing nugget of their ore on the frame.
  Wiki: 080's "Deep Vein mines" entry and `WK_SKILL.Mining`.
