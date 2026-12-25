// DEAD HOURS - the Help page as a field manual: chapters on the left, one page at a time on the right.
// The words live in main.js (renderTab, help); this sorts them into chapters and adds the page about what is new.
(function (SS) {
  const EDITION = '1961-22'; // change it when NEWS changes: the red dot on Help comes back until it is read
  const NEWS = [
    ['Gothic and sinister', "Thirteen new outfits, at the top of the Shop. <b>Gothic</b>: bats that moved into somebody's hair, a cathedral window worn as a halo, a raver from the club under the cemetery <b>and the girl he brought</b> (her shirt lights up, and says so), a singer with one wing, a girl with her dead friend in a coffin on her back, and <b>a man with a gate where his ribs should be</b>. <b>Sinister</b>: a doll full of pins, a fairy with pliers, a choirboy who is still holding the note, a coat with eyes in the lining, a girl who is mostly plant, and an actor wearing everybody's face but his own. All of them have something about them that is alive."],
    ['Everybody has been to the barber', "<b>All the hair is new.</b> It is made of locks now, thousands of strands with a shine running across them and ends that fray, and it stands off the head the way hair does. Some have a new cut to go with it: split dyes, liberty spikes, loops of plait, a side shaved to the skin, two horns."],
    ['Blood moon over Nowhere', "The trees out there are not all grey any more. <b>Some of them are pink</b>, a few standing together, and some nights the colour goes through the whole forest and the petals lie in the snow. Then, on <b>wave five and every fifth wave after it</b>, the moon comes up red. Everything is red. The dead are <b>faster, stronger and harder to put down</b> until it sets, and you see their eyes before you see them. What lies in the snow afterwards is worth it."],
    ['One of one', "Fourteen new outfits, and no two of them share a shape, a cloth or an idea. A deep-sea diver with somebody else in the helmet. A wicker man, already lit. A suit with <b>a television for a head</b>, a gramophone, an empty suit of armour, a goalkeeper, a man with his own weather. For the girls: <b>a chandelier</b>, a nesting doll, a man o' war, a puppet with her strings cut, a beekeeper the bees moved into, an astronaut with <b>the moon in her helmet</b>, and somebody who won every race but one. They are at the top of the Shop."],
    ['Fewer, and all different', "The Shop and the Wardrobe were full of the same look in another colour. <b>Everything that looked alike is one thing now</b>: outfits, headgear, wings and weapon skins. If you owned one that is gone, you own the one it became, and <b>the coins you paid for the rest are back</b> in your pocket."],
    ['Nowhere', "A new map with nothing on it. <b>Snow, fog and trees</b>, all of it grey, and it does not end: pick a direction and walk. There is no Mystery Box, no perks and no doors. After every wave <b>something is lying in the snow</b>, a gun and some ammo, not far from you. And do not think you can walk away from them."],
    ['Be the Dead', "One of you is <b>the dead</b> tonight. You look down on the map with the roofs off, spend <b>blood</b> on what crawls out and where, lay jaws and gas, put the lights out, and <b>climb into a body</b> to finish it by hand. The others have to live until six in the morning. Everybody in the room gets a turn. No friends around? Then you are the dead, against three who want to see the sun. Under More ways to play."],
    ['The way out', "Every map but the Academy and Nowhere has <b>a story of its own</b> now, and an ending. Find what stands in the middle of it, do the four things it asks for, and then face whoever is standing in the door: <b>eighteen new bosses</b>, each with tricks you have not seen. Put them down and the door opens. You can stay and keep fighting, or you can walk out. <b>Leaving counts as a win</b>, and the endings add up: there is something for three, for nine and for all of them. Works alone and online."],
    ['Your own safe room', "A cellar of your own, on the menu. The <b>heads</b> of the Named hang in the hall, one for each you have killed. Your guns are on the wall in the skins they wear: take one down and try it on the plates in the lane, or pull the lever and <b>let one in</b>. Your pets are by the fire, there is a picture of every map to walk through, and a radio. Something knocks, now and then."],
    ['Prestige', "Rank 50 is no longer the end. Give the rank back and start again, up to <b>ten times</b>: a new black and gold emblem, your name in black and gold for everybody to see, and each time something you cannot buy. Five weapon skins, two outfits, a halo, a crown and a grandfather clock. It is under Progress, Contracts and rank."],
    ['Your own rules', "<b>Custom games</b>: how fast they are, how big, how many, how hard they hit, what you carry, how heavy you are, how dark it is. Every set of rules has a short <b>code</b>. Give it to somebody and they play exactly the same thing. Eight sets to start from, or let it surprise you. Under More ways to play."],
    ['Leaderboards', "Who got furthest tonight, and on every map, alone or together. Log in once and your matches count from then on. Swap codes with your friends to see only them. Under Progress."],
    ['Smooth edges', "Railings, roofs and branches no longer look like staircases. <b>Anti-aliasing</b> is in the Options under Graphics: Auto picks what your machine can take, <b>4×</b> and <b>8×</b> look best, <b>Fast</b> costs almost nothing."],
    ['Exit Liquidity', "A new collection for people who were going to be rich by Friday. Ten outfits (<b>the Guru</b>, <b>Laser Eyes</b>, <b>the Whale</b> in her long black coat, <b>the Bag Holder</b> in his barrel), headgear, a mining rig for your back, and ten weapon skins with <b>Bitcoin</b>, <b>Ethereum</b>, Litecoin, Monero and Dogecoin on them. The chart on <b>To the Moon</b> is live: it climbs while you keep shooting."],
    ['Six new companions', "<b>Penny</b> is a bitcoin with legs, <b>Gwei</b> is a floating ether, <b>Pump</b> and <b>Dump</b> are a golden calf and a bear in a tie, <b>Cold Wallet</b> is a frozen piggy bank and <b>Mister Big</b> is a very small whale. In the Shop under Pets."],
    ['Four new wonder weapons', "Every map has one now. <b>The Rookery</b> (Scarecrow Hollow) lets out crows, <b>the Last Train</b> (Tasogare Crossing) runs through whoever is standing there, <b>the Orrery</b> (Hoshikawa Academy) fires a small sun, and <b>the Undertow</b> (Gehenna) opens a pool with hands in it. In the Mystery Box."],
    ['Much smoother', "The game asks far less of your computer and looks the same. Crowds, shadows and big maps cost less, and weaker computers and phones start on settings that suit them."],
    ['Meaner posters', "The map screen has been roughed up: you are seen from below with the gun across your chest, that map's own dead come up behind you, and the sheets are torn, creased and bled on."],
    ['Both hands on it', "On the map posters and in the lobby everybody holds their weapon properly: a hand on the grip, a hand under the barrel. And Grandmother's Nightcap comes in black and in gray, in the Shop under Headgear."],
    ['Hair in the eyes', "Bangs, side-swept fringes and the hair that frames a face are made of real strands now, layered, uneven at the ends and lying close to the head. Dyed streaks run along them."],
    ['A good night\'s sleep', "The boys and girls look a little fresher: open eyes, smaller noses, softer brows. The dead do not."],
    ['Now showing', "The map posters are alive. They lean after your mouse, something drifts through the air on every one, and when you pick another map the old poster is <b>torn off the wall</b>. Beside it: how dangerous the map is, your best wave and its special weapon."],
    ['Four maps, built again', "<b>Ashfall Acres</b>, <b>Sakura Shrine</b>, <b>Scarecrow Hollow</b> and <b>Hadal Station</b> have been pulled down and built from nothing. None of them is any bigger, and two are smaller. Real roofs, rooms you can walk through, and something in each one that wants you to play along."],
    ['The test', "Ashfall Acres was built to be blown up. When the <b>siren</b> goes you have twenty seconds to get under a roof. The dead will not think of it."],
    ['Four strokes', "The bell at Sakura Shrine is yours to ring: stand under it and press <kbd>E</kbd>. Everything near it that is dead lies down again. Ring it four times in one night and the altar opens."],
    ['Harvest home', "The <b>harvester</b> in Scarecrow Hollow still runs. The key is in it. Call it down the lane with the dead behind you, and do not be on the lane yourself."],
    ['Hull breach', "Hadal Station leaks. When the alarm goes, turn a <b>valve</b> (the pumps, or the cold store) before the water reaches your waist, and the pumps kill everything standing in it. Three times, and the diving bell comes back up."],
    ['A new way in', "One list, low on the left, and four of you standing in the chapel behind it. The arrow keys, <kbd>Enter</kbd> and <kbd>Esc</kbd> work everywhere. Every map has a film poster now, and you are on it. <b>Continue</b> goes straight back to the last map you played."],
    ['Weapon mastery', "Every weapon has ten levels and six camos of its own. You earn them by using it: kills, headshots, bosses. The last one, <b>The Dead Hour</b>, runs."],
    ['The chain', "Kill quickly and the kills link up. The longer the chain, the more each one pays, up to double. It breaks if you take too long. Clearing the wave does not break it: it is banked."],
    ['The Book of the Dead', "A page for each of the dead, each boss and each secret. Kill enough of them and the page tells you how to deal with it. Full chapters pay coins and something no shop sells."],
    ['The Nightly Run', "One match a night: the same map, weapon and curse for everybody. Waves 4, 8 and 12 are the bronze, silver and gold seal. Miss a night and you lose nothing."],
    ['So close', "When it is over you see which records fell and the three things you are nearest to. <b>Play again</b> has you back in within seconds."],
    ['Smoother in every joint', "Nobody snaps from one pose to the next any more: running, aiming, reloading, biting and getting up all flow into each other. Your hips turn when you step sideways, the gun swings after the mouse and settles, and the third-person camera slides out from walls instead of jumping."],
    ['Dressed for it', "Every outfit in the Wardrobe has been cut and sewn again. Collars, lapels, hoods, pockets, zips, buttons, belts and cuffs are really there now, cloth folds at the elbow and the knee, coats swing open below the waist, and wool, denim, leather and silk each look like themselves up close."],
    ['Fewer doors', "Hollow Manor, Midnight School, Whispering Woods, Slaughterhouse 9, Ward 13 and Saint Vesper are smaller and simpler. You buy an <b>area</b>, not a door: pay once and every way into it opens. Three to seven purchases a map, and no more getting lost in the cellar."],
    ['The School and the Slaughterhouse', "<b>Midnight School</b> and <b>Slaughterhouse 9</b> are new from the ground up. At the School the <b>blackboard</b> writes by itself: do as it says and you get a gold star. At the Slaughterhouse a <b>siren</b> starts the shift, and what you kill near the overhead line is hoisted onto it. Meet the quota."],
    ['Walls you could knock on', "The rebuilt maps have real depth now: panelling, beams, door frames and window sills that stand out from the wall, joints between bricks and boards, shelves full of real books. And the dead on the floor no longer block a staircase."],
    ['Three old houses, rebuilt', "<b>Hollow Manor</b>, <b>Whispering Woods</b> and <b>Ward 13</b> have been pulled down and built again, many times bigger, with floors above and below. At the Manor the <b>servants' bells</b> ring: go to the room that is asking. In the Woods a <b>white stag</b> wants walking home. In the Ward somebody has to turn the power back on, and then it is time for your medication."],
    ['Saint Vesper', "A neon city in 1947. Seven districts over and under the street, an elevated train, a theatre with nobody in the seats. Now and then the <b>Red Hour</b> comes: every sign turns red, and so do they. Somewhere in the city are <b>seven signs</b> that want lighting."],
    ['Things you throw', "<kbd>X</kbd> throws, <kbd>N</kbd> picks (on a phone: tap the bottle, or hold it). Fire in a bottle, a dinner bell that calls them to a table that is about to explode, and a circle of salt they cannot cross."],
    ['The Glassblower', "Saint Vesper's wonder weapon. Plant glass tubes where you like: neon burns between each one and the next, and nothing walks through it whole."],
    ['Ways to play', '<b>Till Dawn</b>, <b>Boss Parade</b>, <b>Followed</b>, <b>One Bullet</b>, <b>Borrowed Time</b>, <b>Candlelight</b> and <b>Butchery</b>. Each has rules of its own. In <b>Be the Dead</b> one of you plays the horde.'],
    ['Company', "Something can follow you round now: look for the companions in the Shop. Hold <kbd>H</kbd> for emotes. Two of them can save your life, and it is better to find out which before you need them."],
    ['Once upon a time', 'Fourteen people out of the darker fairy tales, and a chest of weapons to go with them.'],
  ];
  // [title, one line, test for the first words of a paragraph]
  const CH = [
    ['new', "What's new", 'What has changed since you were last here.'],
    ['keys', 'Controls', 'What your hands do.', /^Phone/],
    ['night', 'The night', 'Waves, points and how to stay up.', /^(Zombies come|Headshots|Kill chain|Zombies no longer|Shockwave|When you die|Secrets|Game modes|Nightly Run)/],
    ['arms', 'Arms', 'What to hold, and where to get it.', /^(Mystery Box|Wonder weapons|Melee)/],
    ['dead', 'The dead', 'Who is coming.', /^(New zombies|Every map has)/],
    ['places', 'Places', 'What each map does to you.', /^(Midnight School|Hollow Manor|Hellmouth|Gehenna|Nattmark|Midway)/],
    ['spend', 'Spending', 'Points in the night, coins in the morning.', /^(The Night Peddler|Omamori|Perk drinks|Wardrobe|Shop|Weapon skins)/],
    ['you', 'You', 'Rank, contracts, your save.', /^(Rank|Weapon mastery|Book of the Dead|Account)/],
    ['together', 'Together', 'Two to four of you.', /^Online/],
  ];
  let cur = null;
  const KEYS = [['W A S D', 'Move'], ['Shift', 'Sprint'], ['Space', 'Jump'], ['Z', 'Crouch, or slide while sprinting'], ['Left mouse', 'Shoot'], ['Right mouse', 'Aim'], ['R', 'Reload'], ['E', 'Use, pick up, open'], ['V F', 'Knife'], ['1 2 Q', 'Change weapon'], ['X', 'Throw'], ['N', 'Pick what to throw'], ['G', 'Shockwave (perk)'], ['B', 'Make It Rain'], ['L', 'Flashlight'], ['H', 'Emotes (hold)'], ['T', 'Spray your tag'], ['I', 'Look at your weapon'], ['C', 'First or third person'], ['Esc', 'Pause']];
  SS.Manual = {
    unread() { return SS.Save.data.manual !== EDITION; },
    render(body) {
      const cols = body.querySelector('.cols'); if (!cols) return; const pages = {}, reset = cols.querySelector('#resetSave');
      for (const [id, , , re] of CH) { const d = pages[id] = document.createElement('section'); d.dataset.re = re ? 1 : ''; }
      pages.new.innerHTML = NEWS.map(([t, p]) => `<h4>${t}</h4><p>${p}</p>`).join('');
      pages.keys.innerHTML = `<dl class="mn-keys">${KEYS.map(([k, w]) => `<div><dt>${k.split(k.length > 6 && !/^[WQ1]/.test(k) ? '|' : ' ').map((q) => `<kbd>${q}</kbd>`).join('')}</dt><dd>${w}</dd></div>`).join('')}</dl>`;
      for (const p of [...cols.querySelectorAll(':scope > p')]) { // "Bold words: the rest" becomes a heading and its text
        const txt = p.textContent.replace(/^[^\p{L}]+/u, ''), c = CH.find((q) => q[3] && q[3].test(txt)) || CH[2], b = p.firstElementChild;
        if (b && b.tagName === 'B' && p.firstChild === b && /:$/.test(b.textContent)) { const h = document.createElement('h4'); h.textContent = b.textContent.replace(/:$/, '').replace(/^[^\p{L}]+/u, ''); b.remove(); const t = p.firstChild; if (t && t.nodeType === 3) { t.data = t.data.trimStart(); t.data = t.data.charAt(0).toUpperCase() + t.data.slice(1); } pages[c[0]].appendChild(h); }
        pages[c[0]].appendChild(p);
      }
      if (reset) pages.you.appendChild(reset);
      if (!cur) cur = this.unread() ? 'new' : 'keys';
      const w = document.createElement('div'); w.className = 'mn'; w.innerHTML = `<nav class="mn-nav" aria-label="Chapters">${CH.map(([id, t], i) => `<button data-ch="${id}"><i>${String(i + 1).padStart(2, '0')}</i><span>${t}</span></button>`).join('')}</nav><article class="mn-page" tabindex="-1"><header><h3></h3><em></em></header></article>`;
      const pg = w.querySelector('.mn-page'), show = (id) => { cur = id; const c = CH.find((q) => q[0] === id); pg.querySelector('h3').textContent = c[1]; pg.querySelector('em').textContent = c[2]; for (const k in pages) pages[k].hidden = k !== id; w.querySelectorAll('[data-ch]').forEach((b) => { b.classList.toggle('on', b.dataset.ch === id); b.setAttribute('aria-current', b.dataset.ch === id ? 'page' : 'false'); }); pg.classList.remove('in'); void pg.offsetWidth; pg.classList.add('in'); };
      for (const k in pages) pg.appendChild(pages[k]);
      w.querySelectorAll('[data-ch]').forEach((b) => b.addEventListener('click', () => { show(b.dataset.ch); body.scrollTop = 0; if (SS.Audio.ctx && SS.Audio.click) SS.Audio.click(); }));
      cols.replaceWith(w); show(cur);
      if (this.unread()) { SS.Save.data.manual = EDITION; SS.Save.save(); }
      this.dot();
    },
    dot() { const on = this.unread(); document.querySelectorAll('.tab[data-tab="help"], .v-tab[data-go="help"]').forEach((b) => b.classList.toggle('news', on)); },
  };
})(window.SS);
