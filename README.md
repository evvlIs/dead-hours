# DEAD HOURS 🩸

A small third-person zombie wave-survival horror game built with procedural 3D (Three.js). There are no asset files: bodies, guns, textures, blood and sounds are all generated in code.

> Contains graphic violence and gore.

## ▶ Play online
**https://evvlis.github.io/dead-hours/**

Online co-op for 2–4 players is free. One player opens **Online → Create room** and sends the 5-letter code to friends. They open the same link, go to **Online** and join with the code. The host picks the map and everyone deploys together. If you go down, a teammate revives you by holding **E**.

The game uses PeerJS (WebRTC). The free PeerJS server only connects the players; the game data then goes directly between browsers. Some strict networks (school, work, some mobile networks) block direct connections.

## 📱 Phones and tablets (iPhone, iPad, Samsung, other Android)
Open the link in Safari or Chrome and hold the phone sideways.

| Touch | Action |
|---|---|
| Drag on the left side | Walk (push the stick to the edge to sprint) |
| Drag on the right side | Look around |
| FIRE (hold) | Shoot. You can drag it to keep aiming. |
| AIM | Aim down sights, with a light aim assist |
| R / ⇄ / 🔪 | Reload / swap weapon / knife |
| USE | Pick up a weapon or revive a teammate (appears when needed) |
| ☰ | Menu |

On Android the game goes fullscreen automatically. On iPhone, tap **Share → Add to Home Screen** and start it from the icon to get fullscreen. Phones run with lower resolution, no real-time shadows and fewer zombies on screen at once, so the game stays smooth.

## 💬 Chat
When you are in an online room, a chat box shows in the lobby. In a match, press **Enter** or **T** to type, **Enter** to send and **Esc** to cancel; on phones tap **💬**. Messages fade after a few seconds. Joins and leaves are announced.

## ⚙ Settings
Open the **⚙** tab in the lobby, or **Settings** in the in-game menu (Esc / ☰). Changes apply right away and are saved in your browser.

- **Graphics:** quality preset (Low, Medium, High, Ultra), resolution, flashlight shadows, brightness, film grain, FPS counter. The preset also sets how many lamps are lit and how many zombies can be on screen at once. Phones start on Low.
- **Camera:** first or third person (also the **C** key, or 👁 on phones), motion blur (Off, Low, High), head bob and weapon sway.
- **Controls:** mouse or touch sensitivity, aiming (ADS) sensitivity, field of view, invert look, aim assist (touch).
- **Gore & sound:** blood level (Low, Normal, Extreme), screen shake, gun sounds (**Soft & relaxing**: muffled, warm shots with a quiet chime, the default; or **Punchy**: loud, sharp shots), **Zombie sounds** on or off (turns off their groans, breathing, whispers, screeches, screams and boss roars; gunshots, hits and gore stay), volume, ambience.
- **Music:** the built-in Dead Hours score, **My music**, or Off, plus a music volume slider. My music plays audio files you choose from your own device (for example a soundtrack you own). They are saved only in your browser and never uploaded.

## Run it locally
Open `index.html` in Chrome, Edge or Firefox. You need an internet connection, because Three.js, PeerJS and the fonts load from a CDN. There's no build step.

## Controls
| Key | Action |
|---|---|
| WASD | Move |
| Shift | Sprint (uses stamina) |
| Mouse | Aim (click the game to lock the mouse) |
| Left mouse | Shoot |
| Right mouse | Aim down sights |
| R | Reload |
| E | Pick up a weapon |
| 1 / 2, Q, mouse wheel | Swap weapons |
| V | Knife |
| C | Switch first / third person |
| Esc | Pause |

## Gameplay
- **Waves:** wave 1 has 5 zombies, and each wave adds more (5, 8, 11, 14…). Zombies get more health, damage and speed every wave. Runners appear from wave 3, and a Brute leads every 5th wave.
- **New species:** **Spitters** (from wave 4) keep their distance and spit acid that leaves burning puddles, **Stalkers** (from wave 5) run on all fours and pounce, **Bombers** (from wave 6) run at you and explode, hurting everyone close (they also go off when they die), and **Riot** zombies (from wave 7) wear a helmet and body armor that soaks up 70% of body hits: aim for the head. The first one of each kind you meet is announced.
- **Melee weapons on the walls:** every map has two melee weapons hanging on its walls on chalk-outlined boards: Fire Axe, Machete, Nail Bat, Crowbar, Butcher's Cleaver, Katana, Sledgehammer and the Reaper Scythe (500–1600 points). Press **E** to buy one; it takes a weapon slot and you hold it like a gun: fire swings it (hold to keep swinging). Each has its own speed, reach and weight: one swing cuts through up to five zombies, aiming high takes heads, blades take limbs, the heavy ones knock zombies back and stun them, and damage grows with the wave.
- **Mini-bosses every 3 waves:** **The Butcher** (wave 3, 18, …) winds up and charges with a cleaver; sidestep it and shoot it while it is stunned for 1.5× damage. **The Screamer** (wave 6, 21, …) shrieks to slow and disorient you, enrage nearby zombies and call in runners. **The Bloater** (wave 9, 24, …) explodes when it dies, hurting players and zombies nearby, so kill it from range. **The Abomination** (wave 12, 27, …) is a giant stitched together from several bodies, with an extra pair of arms on its back and a second head on its shoulder: it raises all its arms and smashes the ground around it, and as it gets hurt it tears crawlers out of its own body. Back off, then shoot it while it recovers. **The Hollow Bride** (wave 15, 30, …) floats in a bloody wedding gown with her hair over her face; she vanishes and appears right behind you, so keep turning. Every boss has a health bar and drops a medkit, ammo and Blood Money (2× points). The boss order repeats every 15 waves. **Bosses are tougher now:** far more health, and new tricks: the Butcher also throws a meat hook that drags you to him, the Screamer's scream hurts, the Bloater spits bile from afar, the Abomination leaps at you across the map, and the Bride's wail drains the life of everyone close and heals her. Below 40% health every boss turns **enraged**: faster, stronger, using its tricks far more often, glowing red, and calling three more zombies.
- **The dead:** zombies have rotting, veined skin with open sores, sunken eye sockets with clouded eyes, torn-out hair, lipless mouths full of rotten teeth and jaws that hang slack or snap at you as they get close. Some have their ribs showing, some are missing a nose or an ear, some drag a leg, and they all twitch. Their groans are quiet, so the guns and music stay on top.
- **Gore:** headshots deal 2.5× damage and pop heads. Big overkill damage blows zombies apart. Shooting arms tears them off, and wrecking the legs turns a zombie into a crawler. Blood sprays onto walls and floors.
- **Mystery Box:** every map has a glowing box (with a violet light beam so you can find it). Walk up and press **E** (USE on phones) to spend **950 points** on a random weapon. The lid creaks open, a warped music box plays and guns flicker above the box, slowing down until one stays: take it before it sinks back into the box (12 seconds). It never gives you the gun you already carry, and rarer weapons (Sturdy to Wicked) get likelier in later waves. Sometimes a grinning porcelain doll pops out instead: you get your points back and the box flies off to its other spot on the map. In co-op everyone sees the same box show.
- **Points:** every bullet that hits a zombie earns 10 points, and kills earn 60–250 (more for headshots and bosses), so you can afford the box after a wave or two.
- **Loot:** zombies no longer drop weapons (get them from the Mystery Box or the guns lying around each map). They can drop ammo crates, medkits, Blood Fury (2× damage) and Blood Money (2× points).
  - Weapons: pistol, revolver, SMG, shotgun, assault rifle, LMG, **Double Barrel** (two huge blasts, then a break-open reload), **Marksman Rifle** (bolt action, always scoped: aim to look through the scope, only precise when aiming) and **Battle Rifle** (heavy full-auto, pierces three zombies), in 5 rarities from Rusty to Bloodforged (up to 2.4× damage).
- **✦ Wonder weapons:** every map hides one wonder weapon in its Mystery Box (about 1 roll in 15), and that is the only way to get it. Each has its own detailed, animated model and its own shot, and its damage grows with the wave: **Wraith Lantern** (Hollow Manor: a brass blunderbuss with a ghost trapped in a glass lantern; fires ghost orbs that hunt zombies down and burst), **Detention Coil** (Midnight School: a lab-built tesla gun; lightning that jumps through up to six zombies and stuns them), **Thornmother** (Whispering Woods: a living weapon of braided roots; seeds that burst into thorny roots that hold zombies in place), **Atomizer X-9** (Ashfall Acres: a 1950s chrome ray gun; a green ray that tears through everything in line), **Kitsune Fan** (Sakura Shrine: a lacquered war fan with a fox mask; a fan of five blossom blades that cut through three zombies each), **The Ripper** (Slaughterhouse 9: a butcher's motor saw; saw blades that ricochet off walls and take limbs), **Shock Therapy** (Ward 13: an electroshock machine with two paddles; an electric dome that fries everything inside for seconds) the **Hellfire Skull** (Hellmouth: bone, obsidian and a burning skull; screaming skulls that explode and set zombies on fire) and the **Cryo Lance** (Ravenmoor: a white lab-made cryo gun; freezing bolts that lock zombies in blocks of ice, and anything killed while frozen shatters), **Dead Air** (Nattmark: a broken shortwave radio with a brass horn; it screams a cone of static that stuns and tears apart everything in front of you).
- **Soundtrack:** an original score composed in code that reacts to the game. The menu rotates three songs (a slow, sad piano piece, a music box lullaby, and rain-at-the-window piano with a distant theremin). Every map has its own theme on top: a broken music box waltz (Hollow Manor), an out-of-tune celesta nursery tune with a ticking clock (Midnight School), a lonely wooden flute and an owl (Whispering Woods), a 1950s theremin over a walking bass (Ashfall Acres), koto and shakuhachi with taiko (Sakura Shrine), clanking industrial percussion (Slaughterhouse 9), a piano nobody tuned (Ward 13) and heavy metal with chugging guitars and double kicks that gets louder during waves (Hellmouth). When a boss arrives a huge drum-and-brass hit starts its own boss song: choir, church organ riff and melody, taiko and double kicks (with guitars in Hellmouth). In a match, drones and sparse piano play between waves, a bass pulse and industrial drums come in when a wave starts and grow with the crowd, a choir and distorted bass take over for bosses, the music goes muffled when you are nearly dead, and a demonic ritual layer (a low chant on tritones, huge drums, tolling bells and something roaring under the ground) rises under the thickest hordes, plays all the time on Hellmouth and creeps faintly into the lobby. When you die, a slow, sad piece for strings and piano plays.
- **Death:** when you die (or your whole squad does), the camera leaves your body and a 10-second slideshow drifts through the map in grey, with slow fades between the shots and the sad music, before the results. Ending the run yourself skips it.
- **Loading screen:** entering a map shows a 5-second loading screen: the map name in blood, a slowly turning sigil with runes, a drone and a heartbeat that speeds up, whispers, a filling bar and a tip.
- **Sound:** zombie voices are quieter but scarier (a low, rasping, wet groan that gets darker with distance, whispers and clicks when they are close), and kills sound like real liquid: a wet slap, blood gushing and bubbling out, then dripping.
- **Title screen and menu:** the game opens on a title screen: a cracked clock stopped at the dead hour, the DEAD HOURS logo dripping blood and glitching, drifting fog and embers, a zombie rattling a fence in red light, and PRESS ANY KEY (TAP TO BEGIN on phones). Press it and the screen flashes red, the camera swoops through the room and the menu builds itself in. The menu has roman-numeral sections with glitching hover effects, a framed panel with typed headers and blood oozing from its top edge, stats that count up, a camera that leans with your mouse and moves closer to your character in the Wardrobe, and every so often the lights die and something screams in the distance.
- **Lobby (safe room):** when you die, your kills, headshots and wave reached turn into coins (¢). Spend them on 26 outfits (13 for boys, 7 for girls with their own slimmer body, softer face, lashes and fuller lips, and 6 anime), 12 headgear items and 5 perks with 3 levels each. New boys: Varsity Jock, Grease Monkey, Gutter Punk, Night Detective, The Exorcist. New girls: Park Ranger, Final Girl, Night Nurse, Riot Girl, Hex Witch, Bloody Prom Queen. The perks are Thick Skin, Quick Hands, Ammo Belt, Starting Arsenal and **Shockwave**, an ability (press **G**, or ⚡ on phones) that blasts nearby zombies away, damages and staggers them, with a bigger blast and shorter cooldown at each level (it replaces the old Scavenger perk; if you had bought Scavenger, you keep that level as Shockwave). The **Anime collection** has 6 original anime-style outfits (Sailor Uniform, Black Gakuran, Night Shinobi, Stage Idol, Wandering Ronin, Fox Shrine Maiden) with big expressive eyes, anime hair (twintails, spiky, ponytail, long straight) and skirts, plus 5 accessories (Cat Ears, Rising Headband, Fox Mask, Oni Mask, Demon Horns). Then deploy again.
- **Maps:** Hollow Manor, **Ashfall Acres**, **Sakura Shrine**, **Slaughterhouse 9**, **Ward 13**, **Hellmouth**, **Ravenmoor** and **Nattmark** are open from the start. **Ravenmoor** is a dead city at midnight in fog and endless rain: wet asphalt full of puddles, abandoned and burnt cars, an ambulance and a police car whose lights still flash, broken street lamps that flicker or are dead, red alarm lights pulsing in claustrophobic alleys, ruined buildings towering all around with smashed, boarded and a few dimly lit windows, and streets running on past barricades into the fog where figures wander. Inside: Ravenmoor General Hospital (wards, an operating room, a morgue), the police station with its holding cells, burnt apartments with a hidden back room, a military checkpoint and base with razor wire and a crashed helicopter, a sewer tunnel and the underground lab where it began, full of specimen tanks. Lightning, thunder and a siren far away; sometimes someone stands in a window, or watches you from the fog and is gone when you get closer. **Hellmouth** is an outdoor wasteland in hell: a blood-red sky with a blood moon, lightning and thunder, ash ground split by glowing cracks, a river of lava with stone bridges and skull posts, a ruined black temple with a horned demon idol on a throne and a glowing ritual circle, rune obelisks, impaled bodies, bone piles, iron braziers, embers rising and ash falling, and burning volcanoes on the horizon. **Slaughterhouse 9** is an abandoned meat plant: blood-smeared white tiles, rows of carcasses and plastic-wrapped bodies on hooks, butcher tables piled with guts and cleavers, meat grinders with a leg still sticking out, blood drains, plastic strip curtains and flickering tube lights. **Ward 13** is the sealed ward of an abandoned asylum: peeling green paint and padded cells with tally marks and scratches, beds with restraints and bodies under bloody sheets, a morgue with a drawer pulled out, an operating table with an opened-up patient, electroshock chairs and wheelchairs. Sakura Shrine is a cute hillside Japanese shrine in full cherry blossom at golden hour: a vermilion shrine with a two-tier curved roof, torii gates over a stone path, stone lanterns, festival stalls with paper lanterns, a tea house, a koi pond with a red arched bridge, bamboo fences, a snow-capped mountain and a pagoda on the horizon, and pink petals drifting down everywhere. Ashfall Acres is an outdoor 1950s atomic test town at dusk: pastel houses you can walk into, roads, picket fences, a gas station, old cars, a water tower, plaster test dummies, a mushroom cloud on the horizon and falling ash. Midnight School unlocks at wave 5, and Whispering Woods unlocks at wave 8. **Nattmark** is a northern city emptied in a single night, almost silent and very dark: tall plastered apartment blocks over narrow cobbled streets with lamps hanging on wires, a hospital with a long ward corridor and a locked surgery wing, a school, a burnt house, the harbour warehouse, a container yard and a parking garage. Stairs, hatches and ladders take you between floors and under the street: an apartment stairwell up to a fourth-floor corridor, the metro stairs down to two stations joined by a dark tunnel with a stopped train, the sewers, and the hospital morgue. Locked doors open for points (there is always a longer way round), two cracked walls hide rooms with better weapons, evacuation notices and missing-person posters cover the walls, TVs show only static, a phone rings in an empty flat, and something stands at the end of long corridors until you shine a light on it.

## Files
- `js/data.js`: outfits, gear, perks, weapons, rarities, zombie types, map grids (ASCII, easy to edit), save file
- `js/gfx.js`: procedural textures, human and zombie bodies, headgear, guns, synthesized audio
- `js/guns.js`: detailed gun models (sights, rails, red dots and scopes, magazines, rarity inlays)
- `js/post.js`: camera motion blur (post-processing)
- `js/town.js`: the Ashfall Acres town (houses, roofs, roads, props, sunset sky, ash), with static meshes merged for speed
- `js/sakura.js`: the Sakura Shrine map (cherry trees, shrine, torii, lanterns, stalls, koi pond and bridge, pastel sky, falling petals)
- `js/horror.js`: the Slaughterhouse 9 and Ward 13 maps (wall and floor textures, carcasses, grinders, tables, beds, morgue, electroshock chairs)
- `js/box.js`: the Mystery Box (model, animation, music box, doll, co-op sync)
- `js/melee.js`: the melee weapons (models, swings) and the wall buys
- `js/horde.js`: acid spit and puddles, bomber blasts, the Butcher's hook, the Bride's wail, enraged bosses
- `js/wonder.js`: the wonder weapons (models, projectiles, beams, explosions, roots, electric fields, burning, sounds, co-op sync)
- `js/hell.js`: the Hellmouth map (ash and lava, temple, idol, ritual circle, obelisks, sky, lightning, embers)
- `js/city.js`: the Ravenmoor map (streets, ruined buildings, hospital, police station, lab, sewer, military base, rain, fog figures, window watchers)
- `js/nattmark.js`: the Nattmark map (apartment blocks, hospital, school, warehouse, metro stations and tunnel, sewer, morgue; stairs, locked doors and cracked walls; the corridor figure, ringing phones, TV static)
- `js/music.js`: adaptive original soundtrack (Web Audio synth) and the My music player (IndexedDB)
- `js/fx.js`: blood particles, shell casings, bloater gas,, decals, gibs and severed limbs, tracers, muzzle flash
- `js/touch.js`: touch controls for phones and tablets (stick, look, buttons, fullscreen)
- `manifest.webmanifest`, `icon-*.png`: "Add to Home Screen" app icon and fullscreen landscape mode
- `js/net.js`: online rooms over PeerJS (create/join by code, host relays messages)
- `js/game.js`: zombie AI and pathfinding, shooting and hitboxes, dismemberment, waves, loot, HUD, co-op sync (host runs the zombies; guests show them from snapshots)
- `js/main.js`: lobby scene, shop UI, input, main loop. `SS.debug.step(60)` in the browser console advances the game by one second, for testing.
