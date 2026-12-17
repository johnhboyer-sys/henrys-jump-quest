# Jump Quest — Dec 16 revision ("make it really hard")

Source: Henry's voice-chat notes, 2026-12-16. John's calls the same day:

- One hit costs a whole life, no health bar — **whole game, both modes**.
- Galactic question blocks and galactic power-ups — **both modes**.
- **Five new levels, 17–21. Gigalith is the boss of level 21.** "Beat the game" (god skins free) moves to 21.
- Super Duper Duper Sword knight — **exactly as Henry said**: one hit takes all lives, then normal game over (a banked 1-UP still saves you first; an unfinished level re-locks).

Every number below that Henry did not give is a placeholder. Mark it in code with
`// placeholder: not Henry's number`, the convention used across `src/config/`.

## Phase 1 — Lives, hearts, Nearly Impossible, Blue Heart, enemies holding power-ups

**One hit, one life (both modes).**
- Any hit that used to take HP now costs one life: enemy contact, enemy shots, boss contact/attacks/minions, icicles, Mushroom spore, Butterfly sticky rain, Poison Flower (one life on the hit, no poison ticks), Kitty scratch, Water Guy shot. After the hit, the usual respawn on last safe ground and the usual brief invincibility.
- Slow, pin and freeze effects that came with a hit still happen after respawn only if that is simpler; otherwise drop them. A hit is a life either way.
- The HP bar leaves the HUD. Lives stay, start at 5, 1-UPs bank as now.
- Skin max HP no longer matters. Nurse's H heal goes away (purse swing stays). God skin kill stacking keeps the speed bonus and drops the HP bonus. Note each of these in README.

**Heart becomes 1-UP.** Every `heart` block in a normal level becomes a 1-UP block, but keep only one per level, and only in levels 4, 9, 13 and 19 (placeholder) — "very rare". Boss arenas keep their 1-UPs as now. The Heart power-up type goes away. Random rolls that gave Heart give 1-UP.

**Nearly Impossible changes.**
- Normal levels: still one power-up block (already so).
- Boss levels: keep every power-up block (stop cutting the arena to three).
- No Super Star and no God Mushroom: random blocks never roll them, the shop does not sell them in this mode, and a level's fixed star/mushroom blocks roll something else.
- Shellcracker and Galactic Raider: `hitsToKill` 39 in this mode (Henry's number). Other bosses keep the +1000 HP scaling.

**Blue Heart (new throwing power-up).**
- Any power-up question block gives a Blue Heart instead of its usual item 15% of the time (placeholder). Every level that has Dragons also gets one fixed Blue Heart block before the first Dragon (Phase 2 adds Dragons).
- 5 throws per pickup (Henry). ↓ throws it straight up. It hits only flying enemies; one hit kills a Dragon or a Butterfly. Does nothing to bosses (Gigalith's falling swords come in Phase 4).
- Shows in the HUD with its throws left, like Fireball.

**Enemies holding power-ups.**
- Each ordinary enemy has a 1 in 100 chance (Henry) to spawn holding a power-up, drawn from Fireball, Super Star, Cloud (placeholder pool). It glows or shows the item so the player can see it.
- It uses it: Fireball → throws fireballs at you; Star → flashes and is not hurt by stomps for its duration, then normal; Cloud → hops higher.
- Beat it and you get that power-up for 30 seconds (Henry), then it is gone.

## Phase 2 — Six new enemies

All new enemies count as hits that cost a life. Stomp counts are Henry's unless marked.

- **Skeleton** — throws a boomerang that flies out and comes back (dodge it twice). 2 stomps.
- **Spider** — walks along platform tops and the ground, bites on contact. 2 stomps. Henry: a Spider placed on a platform hangs under it and drops on you. It wiggles for 0.6 s once you are within 70 px below it, then falls and walks on the ground (placeholders). Black Widows and boss helpers do not hang.
- **Black Widow** — spider with a red hourglass. One fireball kills it (Henry said fireballs beat it). 10 stomps. Henry: a skin's own attack (purse, hammer, Raider sword, Shellcracker backfire, Primrose shots) kills it in one hit; God Tom's pick-up-and-throw already did.
- **Knight** — walks and swings a sword when close. 3 stomps or 2 fireballs (placeholder).
  - Gray sword: normal hit.
  - Blue sword: freezes you 3 seconds (placeholder), no life lost.
  - Red sword: sends a small fire cloud that chases you for 30 seconds; touching it is a hit.
  - 1 in 100 knights carry the Super Duper Duper Sword (art below): its hit takes all lives. Beat that knight and you get the sword for 30 seconds (Henry's power-up rule).
  - Sword colour odds: gray 50%, blue 25%, red 24%, super 1% (placeholder).
- **Dragon** — flies, shoots small lightning balls. Only the Blue Heart beats it (placeholder: fireballs do nothing).
- **Wolf** — bites; always spawns in a pair. 2 stomps each.

Placement: Skeleton, Spider and Black Widow go in every level, 1–2 of each in normal levels and none inside boss arenas (placeholder). Knights, Dragons and Wolves go only in levels 17–20 and as Gigalith's helpers (placeholder).

## Phase 3 — Galactic question blocks and power-ups (both modes)

- Starry-night question block, one per boss level, inside the arena. Pays once per attempt and does not refill (changed after review: refilling let a kid farm it).
- Roll: 1% Super Duper Duper Sword, 1% galactic health bar, 98% split evenly over the five galactic power-ups.
- **Super Duper Duper Sword**: one hit beats a boss (Henry). Held power-up, ↓ swings, lasts until the level ends or you die (placeholder). Art: purple blade with a diagonal orange-and-blue swirl, purple guard, brown and orange striped handle with a thin purple band (Henry picked his drawing's handle), purple knob.
- **Galactic health bar**: 100 HP for 60 seconds. While it is up, hits take their old HP damage instead of a life. If it empties, you lose one life and it ends (placeholder).
- **Galactic Fireball**: 12 shots (placeholder), colour cycles purple → yellow → blue each throw (placeholder). Purple swaps your place with the enemy hit, bosses too, no damage. Yellow strikes with lightning: kills an ordinary enemy, one ordinary hit on a boss. Blue freezes the enemy 4 seconds (bosses 2 seconds), no damage (placeholder).
- **Galactic Cloud**: hold jump to float for 30 seconds total (Henry).
- **Galactic Super Star**: purple. 9 seconds (placeholder, same as Star). Invincible, and on pickup the game pauses and you pick one other galactic power-up (not sword, not health bar) to hold at the same time. Same boss rule as the Star.
- **Galactic God Mushroom**: purple, 12 seconds (placeholder). God Mushroom plus a picked galactic power-up, as above. Jump spins into a somersault; looks only.
- **Galactic 1-UP**: +2 lives.

## Phase 4 — Levels 17–21 and Gigalith

- World name "Gigalith's Castle" (placeholder). Level names from Henry: 17 Castle Courtyard, 18 King's Hall, 19 Torchlit Keep, 20 Crown Ramparts, 21 Gigalith's Throne, new stone/castle theme. Levels 17–20 normal, 21 boss. Same length and checkpoint rules as 12–16.
- **Gigalith**: giant knight, 41 hits (Henry), 4100 HP (placeholder). Swings giant gray, blue and red swords (no all-lives sword).
- Helpers: one at a time, any ordinary enemy in the game, a new one 3 seconds after the last dies (placeholder for "often").
- First half: stomps hurt him. At half health: only power-ups hurt him, and swords rain from above every 4 seconds (placeholder) with a shadow showing where. A Blue Heart thrown up clears the sword above you; standing under a platform keeps you safe.
- Big Bob sells a Gigalith skin? No — not asked for. Do not add one.

## Phase 5 — Tom's birthday bonus levels

- Only while wearing the Tom skin. On a normal level, 1 in 20 (placeholder) a birthday cake is hidden somewhere off the main path. Touch it → bonus world.
- Two bonus levels (placeholder) where every enemy wears a party hat and coins are three times as thick (placeholder), then the boss: a giant birthday cake that throws Skittles and whose candles sometimes breathe fire (Henry, added later the same day), 30 hits (Henry).
- After the cake: a shop selling every skin with a birthday hat on, 200 coins each (placeholder). Coins are the real shop money already.
- Finishing returns you to the level you found the cake in, at the spot where you found the cake.

## Phase 6 — Art (narrowed by Henry, 2026-12-16 evening)

- Redraw the **bosses only** so they look good, as pixel art: Shellcracker, Galactic Raider, Shellcracker's Mom, Kitty Raider, Shellcracker's Dad, Gardener Shellcracker, Thunder Raider, Gigalith, Birthday Cake. Enemies, players, items and backgrounds keep their current art (Henry).
- Tom skin: super buff, giant jaw (Giga Chad). Look only; stats unchanged. Tom asked for this himself; John kept it.

## Still for Henry (placeholders above stand until he answers)

- Gigalith: "50-50" or "often" for helpers.
- Fireball colour: cycle, or pick?
- Spider: drop on you from under platforms?
- Dragon: can fireballs hurt it?
- Birthday shop prices.
