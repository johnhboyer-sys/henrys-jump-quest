# Jump Quest

A 2D side-scrolling platformer built from Henry and Tom's brainstorm.
Twenty-one main levels, thirteen enemies, nine bosses, twelve playable
skins, two difficulty modes, the Moo Moo rematch hole and a birthday bonus world.

## Run it

```
npm install
npm run dev
```

Then open the URL Vite prints. `npm run build` type-checks and bundles to `dist/`.

Netlify builds the site from GitHub using `netlify.toml`: it runs `npm run build`
and publishes `dist/`.

To play on a phone or iPad over your home Wi-Fi, run `npm run dev -- --host`
and open the "Network" URL it prints on the device instead of `localhost`.

## Controls

| Key | Does |
| --- | --- |
| ← → | Run (A / D also work) |
| ↑ | Jump — hold for a higher one (W / Space also work) |
| ↑ again | Double jump, if you are holding the Cloud |
| ↓ | Use the power-up you are holding (S also works); on the Moo Moo Hole, enters it instead |
| E | Your skin's attack, if it has one (see Skins below) |
| ESC | Pause (Q from the pause card leaves the level; 1–6 switch skin on the shown page; - and = turn pages, if the mid-level switch is on) |
| Shift+R | Restart the level |
| ← → | Normal / Nearly Impossible (menu screen) |
| S | Cycle skins (menu screen) |
| M | Mute (menu screen) |
| H | Put on or take off the selected skin’s birthday hat (menu screen) |

## Touch controls

The keyboard works exactly as above; a touch device (or a desktop browser
with `?touch=1` on the URL, for testing) also gets on-screen circular buttons
drawn over the game — Left/Right, Jump (hold for a higher jump, same as the
keyboard), Down (use the held power-up, or enter the Moo Moo Hole), Attack
(shown for an E attack, Primrose, or either god skin's pick-up/throw) and Pause. Every card the game can show — the pause card, level
clear, game over, the hole's win/lose card, the shop and the hole's boss
picker — also gets big tappable buttons doing the same thing as their
keyboard shortcut, and the menu screen's rows, PLAY, mode switch, skin cycle
and mute are all tappable too. Holding a phone upright brings up a "turn your
phone sideways" overlay below 600px wide in portrait; an iPad plays
letterboxed upright with no overlay. See `src/systems/TouchInput.ts` for the
shared touch state and `UIScene.createTouchControls` for the on-screen
buttons — their exact positions, sizes and alphas are placeholders, easy to
nudge.

## Difficulty modes

Two modes, chosen on the menu with ← →: **Normal** and **Nearly Impossible**.
Each has its own, fully separate save — unlocks, best scores, coins, skins,
purchases, all of it. Normal keeps the original save
(`henrys-jump-quest-save`); Nearly Impossible gets its own
(`henrys-jump-quest-save-nearly-impossible`), starting fresh. The last mode
you picked is remembered in its own key, so the menu opens back into it.

Nearly Impossible changes every normal level and boss arena:

- **Enemies packed more densely** — a second copy of every enemy, offset
  90px inside its own patrol bounds.
- **Wider pits** — every gap between ground slabs grows from 180 to 220,
  still inside a full-speed jump. Everything past the gap (platforms,
  enemies, blocks, coins, icicles, checkpoints, the goal, the boss, the
  player's start) shifts right to make room; boss levels are one ground slab
  and are unaffected.
- **Power-up blocks** — normal levels keep their first ordinary power-up block and boss
  levels keep every block. Fixed Blue Hearts, the level 19 and boss 1-UPs,
  and Galactic blocks keep their contents.
  Ordinary power-up blocks draw from Fireball, Cloud and 1-UP, with a chance
  of Blue Heart. Regular Super Star and God Mushroom are absent from the rolls,
  enemy rewards and shops.
- **Boss fights** — Shellcracker and Galactic Raider each take 39 ordinary hits,
  including in the Moo Moo Hole. Other main bosses gain 1000 HP and their hit
  counts scale up to match. Touching a boss as a Galactic Super Star or Galactic
  God Mushroom counts as one ordinary hit per contact cooldown.

## What is in it

**Player** — a skin, from the table below. Press S on the menu to cycle through
whatever skins are available for the highlighted level. Stomp enemies from
above, or burn them.

**Skins** each have their own run speed, jump and body size. Some have an
attack on **E**. The Nurse uses **E** for her purse swing. The H heal and touch Heal button are gone.

| Skin | How you get it | Run speed | Jump | E attack |
| --- | --- | --- | --- | --- |
| Tom | free | 320 | -760 | — |
| Henry | free | 320 | -760 | — |
| James | Boo Mommy Bag: rent 20 coins / 3 levels, or 1000 forever | 1000 | -760 | — |
| Nurse | Boo Mommy Bag: rent 100 coins / 20 levels, or 1000 forever | 320 | -760 | purse swing, 20 dmg, never hurts bosses |
| Tiny Guy | free forever once you beat the Galactic Raider (level 5) | 370 | -820 | hammer swing, 30 dmg |
| Shellcracker | Big Bob: 100 coins forever, once you have beaten him; also free to wear while replaying level 3 | 320 | -760 | backside fire, 50 dmg |
| Galactic Raider | Big Bob: 100 coins forever, after level 5 | 320 | -760 | star sword — a quarter of an enemy's max HP per hit |
| Shellcracker's Mom | Big Bob: 100 coins forever, after level 8 | 320 | -760 | — |
| Shellcracker's Dad | Big Bob: 100 coins forever, after level 11 | 320 | -760 | — |
| God Tom | Boo Mommy Bag: 1000 coins for both god skins; both free after the last level | 320 | -760 | pick up / throw |
| God Henry | same unlock as God Tom | 320 | -760 | pick up / throw |
| Primrose | Boo Mommy Bag: 750 coins; free after level 11 | 320 | -760 | alternating lightning and fireball |

James's run speed genuinely overshoots — Henry was warned and kept it anyway.
Shellcracker's costume also walks backwards, at 160, when you hold Left and
Right together (everyone else just stands still). The first five bosses ignore E attacks, except Primrose's shots, which count as one ordinary hit (Henry). Gardener Shellcracker and Thunder Raider take Primrose shots only.

**Lives** — you start with 5 plus any banked 1-UPs. In both modes, every hit
that gets past invincibility normally costs one life. Falls also cost a life. You
respawn on the last safe ground with brief invincibility. The HUD shows lives.
If you run out, the game first spends a banked 1-UP to save the run.
Otherwise it locks the unfinished level again.

**Power-ups**, one held at a time, shown in the HUD:

- **Cloud** — a double jump, with a puff of cloud under your feet on the second
  jump. ↓ spends the same air-jump, so either key works.
- **Fireball** — a fireball with eyes. ↓ throws one. 12 charges per pickup.
- **Blue Heart** — ↓ or touch Down throws it straight up. Each pickup gives
  five throws, shown in the HUD. One throw kills a flying enemy. It passes
  through grounded enemies and bosses. It also breaks Gigalith’s falling swords.
  Outside boss arenas, power-up blocks
  have a 15% chance of giving a Blue Heart, except fixed 1-UP and Kitty Suit blocks.
- **Super Star** — 9 seconds of invincibility. Enemies die on contact. Against a
  boss it takes a huge bite instead of killing: the first star drops it to half
  health, and after that it hits like an ordinary attack.
- **God Mushroom** — 12 seconds as an enormous angry toadstool: invincible,
  faster, a much higher jump, a free double jump, and triple damage.
- **1-UP** — adds and banks a life. Normal mode has one fixed 1-UP block in
  each of levels 4, 9, 13 and 19. Nearly Impossible keeps the fixed 1-UP in level 19. Fixed 1-UP blocks pay once per level attempt,
  including in boss arenas. Random blocks can also roll 1-UPs.
- **Kitty Suit** — held, not instant. ↓ scratches in front of you (the same
  kind of swing as a skin's E attack), taking an eighth of the target's max
  HP. Unlimited uses, a short cooldown between them, and **no good against
  bosses** — it never damages one. Not sold, and never rolled by a random
  block.

Star and Mushroom fire the moment you touch them, and **never carry into the
next level** — every level starts you plain, unless you bought one in the shop.

- **Galactic block** — one starry ? block per boss level in both modes. It pays
  once per attempt, even if you die and respawn. It rolls a 1% chance each for
  the sword and health bar, and 19.6% for each of the five other Galactic powers.
- **Super Duper Duper Sword** — ↓ swings. One hit kills any enemy, including
  Dragons and bosses. The block reward lasts until death or level end.
  Defeat a Knight carrying this sword to get it for 30 seconds.
- **Galactic Health Bar** — 100 HP for 60 seconds. Hits drain HP and give you
  a brief grace period. When HP runs out, you lose a life.
- **Galactic Fireball** — 12 shots. ↓ fires in a purple, yellow, blue cycle.
  Purple swaps you with the target if both positions are safe and the target
  can move. Yellow lightning kills ordinary enemies (except Dragons) or deals
  one ordinary boss hit. Blue freezes enemies for 4 seconds and bosses for 2.
- **Galactic Cloud** — hold jump to float for up to 30 seconds total. You can
  still stomp enemies from above.
- **Galactic Super Star** — 9 seconds of invincibility. In Normal, the first
  star hit drops the boss to half health.
- **Galactic God Mushroom** — 12 seconds of God Mushroom powers, with a
  somersault when you jump.
- **Galactic 1-UP** — adds and banks two lives.
- **Galactic picker** — picking up either Galactic form pauses the game while
  you choose a Galactic Fireball, Cloud or 1-UP. Choosing Fireball or Cloud
  can replace a held sword.

**Coins and the shop** — coins come from the level, from ? blocks (a power-up
block has a 50% chance of 4 coins as well as its power-up), 2 for every enemy
you kill and 300 for beating a boss. They go in the bank when you finish a
level. After every normal level **Boo Mommy Bag** turns up on the level-clear
card with his two beige llamas; after a **boss** level, **Big Bob** — a teddy bear
"bigger than everything on screen" — turns up instead, with five llamas of his
own (Henry claims he has "twelve hundred"; that part is a joke). Click either
to shop:

| Item | Price | What you get |
| --- | --- | --- |
| Fireball | 50 | start the next level holding 12 fireballs |
| Cloud | 50 | start the next level holding the cloud |
| Super Star | 100 | the star for the whole of your next 3 levels |
| God Mushroom | 1000 | the God Mushroom for the whole of your next level |
| James (rent) | 20 | wear James for the next 3 levels |
| James (forever) | 1000 | own James for good |
| Nurse (rent) | 100 | wear the Nurse for the next 20 levels |
| Nurse (forever) | 1000 | own the Nurse for good |
| Primrose | 750 | own Primrose early; free once level 11 is clear |
| God Tom + God Henry | 1000 | own both god skins; free after the last level |

Big Bob sells Shellcracker, Galactic Raider, Shellcracker's Mom and
Shellcracker's Dad after each matching boss is beaten — 100 coins each,
forever (Henry's price). Boo Mommy Bag — now a stick man with two beige
llamas — sells the god pair and Primrose.

A bought Star or Mushroom comes back if you fall down a pit. A skin rental
counts down by one level every time you finish a level, whichever skin you
happened to be wearing, and buying any skin puts it on immediately. Renting a
skin you already own, or already have rented, is refused — nothing is sold
twice here either.

**Switching skins mid-level** — behind `SKINS_CONFIG.switchMidLevel` in
`src/config/skins.ts` (on by default). With it on, the pause card shows six available skins per page. Press 1–6 or tap a row
to switch; - and = or the PREV/NEXT touch buttons turn pages. It
refuses if the new body would not fit where you are standing (Tiny Guy ducking
somewhere Tom cannot fit, say). John asked for this over Henry's objection
that it is "cheating" — flip the flag off to remove it without ripping the
feature back out.

**The Moo Moo Cow Mom Hole** — a dark, cow-print-rimmed hole with a sign
above it ("MOO MOO COW MOM HOLE ↓"), sitting on the ground near the start of
every normal level you have already beaten in the current mode (John's rule:
it is a shortcut through a level you have done before, not a way past a new
one; never a boss level, and never a gap in the ground —
purely decoration and a trigger). Stand on it and press ↓ to drop in. Pick
any boss you have already beaten in the current mode with ↑ ↓ and ENTER (or a
click); ESC climbs back out. In Normal mode, the rematch boss has 1000 HP
and a reduced hit count (minimum 6 hits). In Nearly Impossible, it uses
the HP and hit count of the original Normal-mode boss fight, except
Shellcracker and Galactic Raider, which take 39 hits. A fireball block near
the boss sits low enough to bump from the floor.
Winning drops you back into the level you came from, 200px before its goal
flag, so touching the flag clears the level the normal way — the hole can
never be used to skip a boss level, because it only ever exists on normal
ones. **Nothing about the hole touches the bank**: no coins, no best score,
no `recordLevelClear`, just a small "YOU BEAT IT!" card before you return.
Losing all your lives in the hole sends you back to the level's own start,
no re-lock penalty.

**Tom’s birthday bonus world** — when you start a normal level as plain Tom,
both modes give one chance in 20 for a cake to replace a coin above a platform.
Touch the cake, then choose **Continue** on the birthday card to enter Balloon
Lane and Streamer Run. The courses have party hats on every enemy and three
times the main levels’ average coin density. For testing, add `?cake=1` to
force the cake on eligible level loads. If the URL has another flag already,
add `&cake=1`.

You carry your current lives through the courses and into the cake arena.
Extra lives picked up there last for the bonus visit. The cake throws Skittles
in arcs and spreads, and every third attack its candles breathe fire: a
"CANDLE FIRE!" warning, then a stream of flame aimed at where you stood when
it started (Henry's idea). Each hit normally costs one life. The cake has 3,000 HP
and takes 30 ordinary hits in Normal, or 4,000 HP and 40 hits in Nearly
Impossible. Fireballs, Primrose’s shots, yellow Galactic shots and star
contact work as they do against other fireball-vulnerable bosses. The Super
Duper Duper Sword beats it in one hit. The arena supplies refilling Fireball
blocks and a Galactic block.

After the fight, the birthday shop sells every skin with its hat for 200
coins apiece. Each purchase permanently unlocks that skin and hat in the
current mode and puts them on. Tap a skin’s card twice within three seconds
to buy it, or select it with the arrows and press Space twice. The menu’s **Hat** button or **H** toggles the selected
skin’s hat and saves the choice. The regular god-skin shop still sells the
pair together.

Bonus coins go to the bank when you reach the shop, run out of lives or quit.
The cake pays the usual boss coin reward. Select **Done** or press Enter in
the shop to return to the origin level at the spot where you found the cake.
Running out of lives returns you to the origin level’s start with fresh lives
and leaves the level unlocked. The return rebuilds the origin level, as the
Moo Moo Hole does. The bonus world adds no level clears or best scores.

Pause and touch controls work on the courses and in the arena. Shift+R
restarts the current bonus stage with its entry lives and coins. The shop
has a **Pause** button and supports Escape, Shift+R to restart the origin
level, and Q from the pause card to quit to the menu.

**God Tom and God Henry** — sold together by Boo Mommy Bag from the start,
1000 coins, so it is a visible goal from the first time you open the shop.
Clearing level 21 unlocks both at once,
like Tiny Guy after level 5 — no trip to the shop needed. Buying the shop row unlocks both forever. Existing saves that cleared level 16 before this update keep both skins in the mode where they earned them. God Henry has Henry's brown hair and
God Tom's crown. Both have Tom's base stats and a permanent Super Star: ordinary
enemies and their shots cannot hurt them, and touching an enemy kills it. A
boss still hurts them on contact and with its attacks or minions' shots. Touching
a boss also lands a star hit, with the usual contact cooldown: the first hit
drops it to half health, and later hits count as ordinary hits. The star glow
ends on a mid-level skin switch and returns when either god skin is worn again.
Bought and picked-up Stars and Mushrooms keep their own timers.

- **Kill stacking** — each kill while wearing either god skin adds half
  the enemy's speed to your run speed for 9 seconds. Each bonus expires on
  its own. The HUD shows "POWER ×N" while any are active.
- **Pick up and throw** — E picks up the nearest ordinary enemy within about
  80px in front of you (never a galactic minion, never a boss) and carries it
  overhead; E again throws it in the direction you are facing. It kills any
  ordinary enemy it hits on the way (a kill like any other — coins, score,
  a god skin stack) and is destroyed on impact or after 1.5 seconds. It is
  never a hit on a boss — a thrown enemy that reaches one just falls and dies.
- **No flying.** It was in the brainstorm; cut here.

**Primrose** — purple and red armor, Tom's stats, and an E shot on every
press. The first is a fast, straight lightning bolt; the next is a fireball
that looks and moves like the Fireball power-up. The shots keep alternating
without a cooldown. Each deals 12.5 damage to ordinary enemies (Henry's
number), so a Water Guy or Poison Flower takes two. The HUD shows which shot
comes next. On any boss a Primrose shot counts as one ordinary hit (Henry);
Gardener Shellcracker and Thunder Raider set `primroseOnly` in their `BossDef`
and take nothing else.

**Enemies**

Ordinary enemies have a 1 in 100 chance to carry a power-up. Look for its
icon above the enemy. Fireball carriers shoot at players within 390 pixels
horizontally and at roughly the same height. Cloud carriers hop or bob higher.
Spiders and Black Widows never carry Cloud. Star carriers flash and shrug off stomps for nine seconds
once you come within one screen width.
Defeat a carrier to get its power-up for 30 seconds. When a Fireball or Cloud
reward expires, you get your old held power-up and its charges back unless
you picked up a replacement. Nearly Impossible carriers get Fireball or Cloud.

- **Mushroom** — plants itself, then lobs a spore. Stompable.
- **Fire Foe** — a living flame that hops and spits fireballs. Burn it with fire.
- **Snappy Turtle** — plods until you come close, then charges and bites. Stompable.
- **Butterfly** — flies overhead and drips rain.
- **Kitty** — patrols, then dashes in for a scratch. Stompable.
- **Water Guy** — a hopping blue droplet with 25 HP. Primrose's lightning defeats it.
- **Poison Flower** — a still flower with 25 HP. Its poison shot costs a life
  on impact. Use Primrose fire or the Fireball power-up to kill it.

- **Skeleton** — throws a boomerang that can hit on the way out or back.
  Two stomps.
- **Spider** — patrols the ground. One placed on a platform hangs underneath it, wiggles when you come near, then drops on you. Its bite costs a life.
  Two stomps.
- **Black Widow** — the spider with a red hourglass. Ten stomps, one fireball, or one hit from a skin's own attack.
- **Knight** — swings when you get close. Three stomps or two fireballs.
  A gray sword takes one life, a blue sword freezes you for three seconds,
  and a red sword sends a fire cloud after you for 30 seconds. Hits during
  a freeze or in the two seconds after it ends cannot freeze you again.
  Each Knight can have one fire cloud at a time. The cloud
  takes a life on contact and clears on death, level clear, or restart.
  One knight in 100 carries the Super Duper Duper Sword. Its hit takes all
  remaining lives, and a banked 1-UP can still save the run.
- **Dragon** — flies and shoots small lightning balls. One Blue Heart beats it.
  Landing on a Dragon bounces you off without hurting either of you. Side
  contact can cost a life. All other attacks leave it unharmed.
- **Wolf** — patrols and bites. Wolves come in pairs and take two stomps each.

Each stomp on a multi-stomp enemy bounces you and flashes the enemy when it
takes damage. If the enemy survives, you have a quarter second of contact
protection from that enemy. Releasing jump preserves the full stomp bounce.
Skeletons, Spiders and Black Widows patrol levels 17–20 and also appear in
earlier levels. Knights and Dragons patrol the four castle levels, and Wolves
join them in levels 19 and 20. Each level with a Dragon has a fixed Blue Heart
block before its first Dragon in both modes. Knights patrol at least 200 pixels
from pit edges. Ordinary enemies can appear as helpers in Gigalith's arena. Water Guys appear only while you wear Primrose.

**Hazards** — rings of icicles spin on a fixed point. Touching one costs a life.

**Bosses**

**Shellcracker**, 1,010 HP (Henry raised it from 1,000; `hitsToKill` is still
16, so the fight is the same length). Alternates two loudly telegraphed attacks:
arcing shells that can reach the side ledges, and a stream of fire along the
ground that cannot. So the floor is safe from shells and exposed to fire, and
the ledges are the other way round — that trade is the fight. Halfway down it
enrages and speeds up. Only fireballs hurt it; the arena has ? blocks that
refill so you can never run dry. It marches forward at you and never backs off.

Its fire comes out of its backside. That began as a sprite-flip mistake, it made
the boys laugh, and it is now deliberate — see `faceTarget` in `BossBase.ts`.
Please do not fix it.

**Galactic Raider**, 10,000 HP, "Pillager of Stars". Ordinary attacks bounce off
its star-plate armour — **only power-ups hurt it**, which is the puzzle of the
fight. A fan of galactic bullets and a star sword swipe both have long warnings.
The swipe covers the ground directly in front of the Raider. Its third attack
calls in galactic minions with three times their usual HP.

Big HP numbers are for show. What actually sets fight length is `hitsToKill` in
`config/bosses.ts`: each landed power-up hit removes `maxHp / hitsToKill`, so a
10,000 HP boss and a 1,000 HP boss both die in a sensible number of hits.

**Gardener Shellcracker** guards level 14. It needs 17 Primrose hits. It calls Butterflies, Water Guys and Poison Flowers, rains water from above, and grows plant walls. Fire breaks a wall after three hits; lightning does not. Each wall leaves a gap aligned with a reachable ledge, so a Primrose shot can always reach the boss. All attacks show a warning. Its minions use the eight enemy cap.

**Thunder Raider** guards level 16. It needs 18 Primrose hits. It floats through the heights that floor and ledge shots can reach. It calls Water Guys, sends a rain cloud after the player, and marks three ground strikes one second before they land. The cloud lasts five seconds. Each boss grows more fierce below half health.

**Gigalith** guards level 21 in Gigalith's Castle. He has 4,100 HP and takes
41 ordinary hits in Normal, or 51 with 5,100 HP in Nearly Impossible. He walks
toward you and warns before each swing. Gray takes a life, blue freezes for
three seconds, and red calls one chasing fire cloud at a time. His first helper
appears three seconds after he wakes, and the next appears three seconds after
the last dies. A Wolf pair counts as one helper until both die. Each helper
gets a 420 ms warning flash. The first appears ahead of you, then helpers
alternate between behind and ahead. Helpers carry no power-ups, and helper
Knights use gray, blue or red swords.

Stomps bounce you off Gigalith and deal one hit until half health. After the
flash and banner, stomps bounce you and show “POWER-UPS ONLY!”
Fireballs, yellow Galactic shots, Primrose's shots and star contact all work.
The Super Duper Duper Sword still wins in one hit. A sword falls toward your
marked spot every four seconds. The shadow marks the first solid surface in its
path, which the sword reaches after 0.9 seconds. Platforms and question blocks
give cover. You can also throw a Blue Heart up to break the sword. Sword rain
waits until at least one second after your freeze or respawn grace ends. Galactic
Blue pauses Gigalith's rain and helper timers. Rain shadows disappear when you
die or defeat Gigalith. The arena has
refilling supplies and a Galactic block that pays once per attempt. The Moo Moo
Hole offers Gigalith after you beat him. Big Bob's stock has no Gigalith skin.

### Levels

| ID | Name | Type |
| --- | --- | --- |
| 1 | Green Hills | Platforming |
| 2 | Frostfire Caves | Platforming |
| 3 | Shellcracker's Shore | Boss |
| 4 | The Star Road | Platforming |
| 5 | Raider of the Void | Boss |
| 6 | Kitty Meadows | Platforming |
| 7 | Frozen Falls | Platforming |
| 8 | Mom's Beach House | Boss |
| 9 | The Impossible Climb | Platforming |
| 10 | Kitty Raider's Lair | Boss |
| 11 | Boo Boo Bot's Base | Boss |
| 12 | Primrose Gardens | Platforming |
| 13 | Puddle Path | Platforming |
| 14 | The Gardener's Greenhouse | Boss |
| 15 | Stormy Heights | Platforming |
| 16 | Thunder Raider's Sky | Boss |
| 17 | Castle Courtyard | Platforming |
| 18 | King's Hall | Platforming |
| 19 | Torchlit Keep | Platforming |
| 20 | Crown Ramparts | Platforming |
| 21 | Gigalith's Throne | Boss |

Levels 12–16 introduce Water Guy and Poison Flower. Levels 15–16 use a grey storm sky. If you start one of these levels without Primrose and have her skin, the game shows an ESC skin switch hint. The Moo Moo Hole offers each new boss once beaten. For either Primrose-only rematch, it lends Primrose for that fight.

Levels 17–21 make up Gigalith's Castle, with stone walls, banners and torches.

### Placeholders for levels 12–16

All new positions, layout sizes and art shapes are placeholders; Henry kept the level names. So are the choices below, except those marked as Henry's; the new code marks chosen numbers with `// placeholder: not Henry's number`.

- **Water Guy:** 90 speed, 44×50 body, 520 range, 1700ms shot gap, 340 shot speed, 2400ms shot life, and 70 score. Elite copies use the old threefold HP and 1.35 speed scale.
- **Poison Flower:** 44×50 body, 520 range, 2100ms shot gap, 240ms warning, 300 shot speed, 2600ms shot life and 70 score.
- **Gardener:** 1700 display HP, 160×130 body, 2300ms attack gap, 950ms warning, half HP enrage, three attack rotation, 700ms attack hold. Its rain lasts 3.5s; drops spawn every 260ms and fall at 380 speed. Walls stand 190px to either side, with a 69px gap (y 495–564) at ledge height; each takes three fire hits, and only fire hurts them (Henry). The rematch gains a ledge at x1340, y550.
- **Thunder Raider:** Primrose-only rule (Henry: "yes for now"), 1800 display HP, 160×130 body, 2200ms attack gap, 950ms warning, 100 move speed, half HP enrage, three attack rotation and 700ms attack hold. It floats around y615 with a 25px rise and fall, and passes through ledges. It calls two Water Guys 350px to either side. The chase cloud lasts Henry's 5s, tracks at 30% of the gap per rain tick, and drops water at 380 speed. Three strikes (Henry's) warn for 1s, start 700ms apart, and use a 70px mark.
- **Feedback and hint:** immune notes wait 550ms between displays and fade over 750ms; the hint waits 450ms after entry. The storm backdrop's bands, clouds and rain are art choices.

## Decisions the brief left open

The brainstorm deliberately left a lot unspecified. What I chose, and why:

- **Five levels** — three platforming, two boss arenas.
- **Deaths cost steps, not levels.** The game quietly remembers the last ground
  you stood on safely and puts you back there. Checkpoint flags still exist as
  visible landmarks, but they are no longer the only thing standing between a
  kid and the start of the level.
- **Re-locking only takes the unearned level.** Henry and Tom asked for levels to
  re-lock on death. Losing a level you had already beaten would be miserable, so
  the penalty can only ever remove the *next* level — the one you had been given
  but never finished.
- **Stomping kills.** Not in the brief, but a platformer that feels like the one
  they described needs it.
- **A single power-up slot.** Picking one up replaces the last. Keeps the HUD to
  one line and ↓ to one meaning.
- **The block coin roll pays only on a block's first bump.** Boss-arena blocks
  refill every nine seconds, and a roll on every refill made the arena a coin
  farm.
- **Bought Stars and Mushrooms count down when you finish a level**, not when
  you start one, so quitting never wastes one.
- **One bought transformation at a time.** A Star and a Mushroom cannot both
  run, so the shop will not sell the second while the first has levels left.
- **Nothing is sold twice.** Anything already waiting for you is greyed out,
  and so is a second Fireball or Cloud — there is one held slot, and the new
  one would quietly push out the one you paid for.
- **Boss damage is capped** at 10% of its max HP per hit, so no single trick ends
  the fight early.
- **Icicle traps sit well back from pit edges.** A hit taken on the lip of a gap
  knocks you in, and no amount of skill saves you from that.
- **ESC pauses instead of quitting, and restart needs Shift.** A bare R sits
  right next to the WASD keys.
- **Original boss**, named Shellcracker rather than the Nintendo character the
  kids first reached for.
- **Art is drawn in code** (`src/scenes/BootScene.ts`), one function per texture.
  No asset pipeline to keep in sync. At the end of boot, `inkAll` gives the
  cast, pickups and props a dark outline and lit/shaded rims
  (`inkTexture` in `src/systems/Paint.ts`); add a new sprite's key there to
  give it the same finish. Ground and platforms are dressed with turf, snow,
  sand or crystal caps and shaded edges in `src/systems/Terrain.ts` — purely
  visual, the physics body is still the plain slab. Backdrops
  (`src/systems/Backdrop.ts`) are painted once per theme with the canvas 2D
  API into tiling parallax layers; switching theme frees the old theme's
  textures to keep memory low on phones.
- **Sound is synthesised** (`src/systems/SoundSystem.ts`) — short WebAudio blips,
  no audio files.
- **Fixed 1280x720, scaled to fit.** `Scale.RESIZE` misbehaves in embedded panes.

### Skin numbers that are placeholders, not Henry's

The skins brief gave exact numbers for some stats (marked (H) in the design
notes) and left the rest for this pass to fill in. Every one of these lives in
`src/config/skins.ts` with a `// placeholder: not Henry's number` comment, so
they are easy to find and easy to change:

- **Tiny Guy's run speed (370), jump (-820), and body size
  (26×36)** — nothing in the brief pinned these down beyond "much smaller".
- **Shellcracker and Galactic Raider's run speed (320) and jump
  (-760) as skins** — set equal to Tom's, since nothing suggested the boss
  costumes should move differently from an ordinary kid.
- **All four attack cooldowns** (purse 400ms, hammer 450ms, sword 400ms,
  backfire 500ms) — Henry specified damage, not pacing.
- **The melee swing hitbox** (roughly 64×50 in front of the player) and the
  backfire projectile's speed and lifetime.
- **Rentals count down whichever skin you actually wore**, not just the rented
  one, and every active rental counts down together — tracking per-skin
  play-time felt like more machinery than a kid's shop needs.
- **Buying a skin puts it on immediately.** Not asked for, but leaving a freshly
  bought skin unworn seemed like the more confusing default.
- **`SKINS_CONFIG.switchMidLevel` defaults to on.** John's call, over Henry's
  "that's cheating" — see Controls and the shop section above.

### Placeholders from the new skins and trader

- **Mom, Dad, God Henry and Primrose stats**: 320 run speed and -760 jump, copied from Shellcracker or Tom. Their shared 42×58 body and 48×62 art size are copied too.
- **Primrose shots**: each deals Henry's 12.5 damage; on a boss it counts as one ordinary hit. The lightning bolt moves at 900 pixels per second and lasts 1200ms; the fireball uses the power-up's movement. Lightning art is 44×22 pixels.
- **God skin shimmer**: alpha 0.25–0.8, scale 0.85–1.15, over 550ms. Mom's curls, Dad's glasses and Primrose's armor use hand-picked art coordinates and sizes in `BootScene.ts`.
- **Pause card**: six skins per page; the page label and buttons sit at about y=649–650, with a message at y=690. The shop rows start at y=160, 36 pixels apart, with details six pixels below the last row.
- **Boo Mommy Bag's stick-man art**: hand-picked shapes; Henry kept the name.

### Placeholders from the modes / Kitty suit / hole / God Tom slice

Every one of these lives with a `// placeholder: not Henry's number` comment
in `src/config/game.ts`, `src/config/hardMode.ts` or `src/config/mooMoo.ts`:

- **← → switches mode on the menu**, and its own localStorage key is named
  `henrys-jump-quest-mode` — nothing in the brief named a key or a control.
- **Fully separate saves per mode**, down to unlocks, scores, coins, skins
  and purchases — Henry only asked for separate saves and high scores; this
  pass took "fully separate" as the simplest, least surprising reading.
- **Enemy density: a second copy, offset 90px** inside the enemy's own patrol
  bounds — Henry asked for "packed more densely", not a number.
- **Gap widen: 40px** (180 → 220) — chosen to still sit inside a full-speed
  jump of about 270px, so the level stays winnable, just tighter.
- **Boss `hitsToKill` scaling formula** (`hitsToKill * (hp + 1000) / hp`,
  rounded) — otherwise the extra HP would change nothing, since fight length
  is set by `hitsToKill`, not HP; see the Bosses section above.
- **Random block odds** — each power-up has one equally weighted slot.
  Nearly Impossible excludes Star and Mushroom.
- **Kitty suit scratch cooldown (250ms)** — Henry specified the damage (an
  eighth of the target's max HP), not the pacing between scratches.
- **God skin kill stacks** — half the defeated enemy's speed per stack.
- **God Tom's pickup range (~80px), throw speed and throw lifetime (1.5s)** —
  Henry specified the shape of the move, not these numbers.
- **God Tom's art** — a golden glow and a crown on Tom's own sprite, base
  stats equal to Tom's.
- **The Moo Moo Hole's position (`playerStart.x + 260`), the hole boss's
  arena position (x ≈ 1800), its minimum `hitsToKill` (6, so it can never be
  a one-hit kill), and the return spawn point (200px before the goal)** —
  the brief said "a weaker copy" and "at the start of every level"; these
  pin down exactly where and how much weaker.
- **The Moo Moo arena itself** (a new `MOO_MOO_ARENA`-style template in
  `src/config/mooMoo.ts`: flat ~2400px ground, two dodge ledges and a high
  one like level 3, four refilling blocks) — built to match the brief's
  description, not copied from an existing level.
- **The menu's three-column level grid** fits all 21 levels. The Moo Moo Hole
  picker uses two columns when more than six bosses are available.

## Adding to it

- **A level** is data: add a `LevelDef` to `src/config/levels.ts`. Platform x/y is
  the top-left corner; anything standing on the floor is placed by its feet.
- **An enemy** is a stat block in `src/config/enemies.ts`, a texture in
  `BootScene`, and a subclass of `Enemy` implementing `behave()`.
- **A power-up** is an entry in `src/config/powerups.ts` plus a case in
  `GameScene.onPickup`.
- **A boss** is a def in `src/config/bosses.ts` plus a subclass of `BossBase`
  supplying `pickAttack`, `telegraphFor` and `launchAttack`.
- **A skin** is a `SkinDef` in `src/config/skins.ts` (stats, body size, optional
  E attack), poses drawn in `BootScene`, and its unlock/shop rule wired into
  `availableSkins` and `blockedReason` in `src/systems/SaveSystem.ts`.
- **Tuning** — jump height, speed, damage and cooldowns all live in
  `src/config/game.ts`.
- **Nearly Impossible's level changes** are one pure function,
  `nearlyImpossible()` in `src/config/hardMode.ts`, over a `LevelDef` — add a
  level to `LEVELS` and it is covered automatically, no extra wiring.
- **The Moo Moo Hole** is `mooMooArena()` and `weakenHoleBoss()` in
  `src/config/mooMoo.ts`, plus `HoleScene.ts` for the picker — generic over
  whichever bosses `BOSSES` holds.

## Layout

```
src/
  config/     levels, enemies, bosses, power-ups, tuning, hard mode, the hole
  entities/   Player, Projectile, blocks, pickups, flags, hazards, the hole
    enemies/  Enemy base + Mushroom, FireFoe, SnappyTurtle, Butterfly
    bosses/   BossBase + Shellcracker, GalacticRaider
  scenes/     Boot (all the art), Menu, Game, UI, Shop, Hole
  systems/    Backdrop, SaveSystem, SoundSystem, ModeSystem
```

Progress (unlocked levels, levels cleared, best scores, banked 1-UPs, your
chosen skin, your coins and anything bought in the shop) is saved to
`localStorage`.

## The mid-level reset bug

Reported as: *"you get about halfway through a level and it sends you back to
the beginning."* Two real causes, both fixed:

1. **Checkpoints sat behind the early hazards.** Level 1's first flag was at
   x=1800 but its first pit was at x=1400; level 2's first flag was at x=2200
   with pits at 900 and 1900. Dying at an early hazard genuinely rewound the
   whole level. Deaths now return you to the last ground you stood on safely.
2. **A bare `R` restarted the level instantly**, and R is one key away from
   WASD. Restart now needs Shift, and ESC opens a pause card rather than
   dumping you out.

## The levels 6-11 expansion

Six more levels, a new enemy, and three new bosses — all Shellcracker's
family, since that was too good a joke to leave alone.

- **Kitty** — a small cat that patrols, then dashes in fast for a scratch and
  pauses before going again. Stompable.
- **Shellcracker's Mom**, "The Big-Haired Menace" — hand whip, spanking hands
  and her own backside fire breath. She keeps three minions alive at all
  times, drawn at random from mushrooms, snappy turtles and kitties, and every
  one of them vanishes the moment she does.
- **Kitty Raider**, "Queen of Scratches" — furballs, a scratch-mark swipe, and
  a screech that stuns for 3 seconds and cannot be dodged. Fairness rule: she
  does nothing else until the stun has ended plus a buffer. Starts the fight
  with three kitties, and every one that dies is replaced by three more, up to
  the game's usual 8-alive cap.
- **Shellcracker's Dad, "Boo Boo Bot Head"** — laser eyes (he puts his glasses
  on first), a spank, backside fire, and a computer he gets out to call in up
  to two reinforcements at a time.

All three fights work like Shellcracker's: only fireballs (and star/mushroom
touches) hurt them, long loud telegraphs, and an enrage at half health. Their
minions are never galactic and never bosses — that distinction stays the
Galactic Raider's alone.

**Minions got an owner.** `spawnMinion` now takes an optional `owner` so a
boss can find and clear exactly the enemies it summoned, and an optional
`galactic` flag (default true, so the Raider is unchanged) for a boss that
wants an ordinary-strength minion instead. A boss def can set
`clearMinionsOnDeath` to have every minion it owns pop when it dies.

**Tiny tunnels.** A `LevelDef` can carry `tunnels`: solid walls with a 44px
slot above the floor. Tom (58 tall) cannot fit through; Tiny Guy (36 tall)
can. A sign reading "TINY GUY ONLY" marks the entrance. All three new boss
levels put one between the approach and the arena.

Every new number not explicitly given by Henry is marked `// placeholder: not
Henry's number` at its definition in `config/bosses.ts` and
`config/enemies.ts` — level names among them, since none of the six were
specified.
