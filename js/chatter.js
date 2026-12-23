// DEAD HOURS — survivors with something to say.
// Every collection of outfits has its own voice: how it sounds and what it says when a wave starts, when it bleeds, when a door
// stands where there was none. A line is a short subtitle at the bottom of the screen and a murmur made of its own vowels
// (no recordings). In co-op everyone hears you, from where you stand: { t: 'say' }.
//   g.talk.ev('wave')              something happened: maybe a line (each kind has its own chance and patience)
//   g.talk.line(name, text, voice, pos, vol)   somebody else says something (a survivor you found)
// Settings → "Survivor voices": on, subtitles only, off.
(function (SS) {
  const pick = SS.pick, rand = SS.rand, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), $ = (id) => document.getElementById(id);

  // chance, seconds since the last line that it needs, how long it may wait for the last one to end
  const WHEN = { start: [1, 0], wave: [0.42, 9], boss: [0.9, 3], low: [0.85, 7], dry: [0.6, 8], streak: [0.5, 11], last: [0.4, 9], clear: [0.45, 6], gun: [0.8, 6], idle: [1, 24], hap: [0.85, 3], funeral: [0.6, 4], face: [1, 0], back: [1, 2], win: [1, 0], mate: [0.9, 4] };
  const MATE = ['Hold on! I\'m coming!', 'Get up! Get up!', 'Somebody\'s down!'];
  const SAY = {
    tale: {
      start: ['Once upon a time, somebody locked the door.', 'I know how this one ends. I was there.', 'No breadcrumbs this time.'],
      wave: ['And then there were more.', 'They huffed. They puffed.', 'Who\'s been sleeping in my house?', 'Let us in, let us in. No.'],
      boss: ['What big teeth you have.', 'Every story has one of you.', 'That one was always in the woods.'],
      low: ['Three drops of blood on the snow.', 'Not yet. This isn\'t the last page.', 'My red is showing.'],
      dry: ['Not one bean left.', 'The purse is empty.', 'I should have wished for bullets.'],
      streak: ['And into the oven with you.', 'Off with the heel, off with the toe.', 'I told you not to open it.', 'And the wolf said nothing more.'],
      last: ['One little one left.', 'Come out, come out. I have gingerbread.'],
      clear: ['They did not live happily.', 'Turn the page.', 'Fill them with stones. Sew them up.'],
      gun: ['A gift. Gifts always cost something.', 'That was the first wish.'],
      idle: ['The birds ate the breadcrumbs.', 'Grandmother, is that you?', 'Twelve strokes, and I still have both shoes.', 'Somebody is counting my bones through the bars.'],
      hap: { door: 'The seventh door. I promised I wouldn\'t.', fiddler: 'Nobody paid him, did they.', dark: 'There goes the last match.', funeral: 'Glass would have been nicer.', bell: 'Midnight. I should run.', rain: 'It was snow, in the story.', thief: 'Little man! I know your name!', alive: 'Follow my voice. Not the lights.' },
      funeral: ['She\'s only sleeping. They always say that.'], face: ['Mirror, mirror, get OFF!'], back: ['A kiss? No. Just spite.'], win: ['And if they have not died, they are living still.'],
    },
    everyday: {
      start: ['Okay. Okay. Just until morning.', 'I locked that door. I\'m sure I locked that door.', 'I had work tomorrow.'],
      wave: ['There\'s more of them?', 'Nope. Nope nope nope.', 'Here they come again.', 'Who keeps letting them in?'],
      boss: ['What is THAT?', 'That one\'s bigger. Why is it bigger?', 'I am not getting paid for this.'],
      low: ['That\'s a lot of blood. That\'s mine.', 'I need to sit down for a minute.', 'Don\'t faint. Don\'t faint.'],
      dry: ['Empty. Of course it\'s empty.', 'I\'m out!', 'Click is not a good sound.'],
      streak: ['Did you see that? Did anybody see that?', 'I\'m getting good at this. That\'s awful.', 'And stay there!', 'Sorry! Sorry. Sorry!'],
      last: ['One left. Where is it?', 'I can hear the last one breathing.'],
      clear: ['Is it over? Tell me it\'s over.', 'I\'m never going to a party again.', 'Water. Water and bullets.'],
      gun: ['This is far too big for me.', 'How do you even hold this?'],
      idle: ['It\'s too quiet.', 'My phone\'s at one percent.', 'Did something just move?', 'I should have called my mum.'],
      hap: { door: 'Who puts a door there?', fiddler: 'Is that... music?', dark: 'No. No no no. The lights.', funeral: 'Don\'t look at them. Keep walking.', bell: 'Church? Now?', rain: 'That\'s not water.', thief: 'Hey! Come back with that!', alive: 'There\'s someone! Hold on, I\'m coming!' },
      funeral: ['I am so sorry for your loss.'], face: ['Get it off! Get it OFF!'], back: ['Still here. Somehow.'], win: ['I\'m alive. I\'m actually alive.'],
    },
    ward: {
      start: ['The night nurse never came.', 'I counted the beds. One too many.', 'Is it time for my pills?'],
      wave: ['Visiting hours are over.', 'They let everybody out.', 'More patients.', 'Room four is awake.'],
      boss: ['That\'s the doctor.', 'He did my operation.', 'That one I remember.'],
      low: ['The stitches are opening.', 'I can see the ceiling tiles again.', 'It doesn\'t hurt. That\'s bad.'],
      dry: ['The needle\'s empty.', 'No more medicine.', 'It only clicks.'],
      streak: ['Take your medicine.', 'Lie down. Lie down. Lie down.', 'Discharged.', 'Nurse? This one\'s finished.'],
      last: ['One didn\'t take his pills.', 'There\'s one left under the bed.'],
      clear: ['Lights out.', 'They\'ll be back for the beds.', 'I feel much better now.'],
      gun: ['This will calm them down.', 'Is this mine? It has my name on it.'],
      idle: ['I was told I was cured.', 'The walls used to be softer.', 'Somebody is humming. It\'s me.', 'How long have I been asleep?'],
      hap: { door: 'That\'s not on the floor plan.', fiddler: 'Music therapy.', dark: 'They always turn it off at nine.', funeral: 'They walk by every night. Nobody believes me.', bell: 'Dinner.', rain: 'I\'ve bled more than this.', thief: 'He took my teeth!', alive: 'Someone\'s out of bed.' },
      funeral: ['I know this one. I know all of them.'], face: ['Not the mask! Not the mask again!'], back: ['They always bring me back.'], win: ['They signed the papers. I can go.'],
    },
    menacing: {
      start: ['Who\'s first.', 'Good. It\'s dark.', 'I brought my own nails.'],
      wave: ['More meat.', 'Next.', 'Keep coming.', 'Queue up.'],
      boss: ['Finally. A big one.', 'I want its head.', 'You, I\'ve been waiting for.'],
      low: ['That tickled.', 'I\'ve had worse at breakfast.', 'Now I\'m angry.'],
      dry: ['Hands it is.', 'Empty. Lucky for you.', 'Reload, or bite.'],
      streak: ['Stay down.', 'Like wet paper.', 'Is that all you\'ve got in you?', 'Hah. It\'s all coming out.'],
      last: ['Come here, little one.', 'One. Run.'],
      clear: ['I wasn\'t finished.', 'Sweep up.', 'Boring.'],
      gun: ['Oh, that\'s nice and heavy.', 'This\'ll make a hole.'],
      idle: ['Say something. I dare you.', 'I\'m getting hungry.', 'Where\'d they all go?', 'I can smell you.'],
      hap: { door: 'I don\'t knock.', fiddler: 'Play something faster.', dark: 'Good. I work better like this.', funeral: 'Make room for a few more.', bell: 'Kneel. That\'s right.', rain: 'Smells like home.', thief: 'Run, then. Run!', alive: 'Stop crying. I\'m coming.' },
      funeral: ['I probably put him in there.'], face: ['I\'ll eat it. I swear I\'ll eat it.'], back: ['You\'ll have to try harder.'], win: ['That\'s it? That\'s the night?'],
    },
    carnival: {
      start: ['Ladies and gentlemen... the doors are locked.', 'Welcome, welcome! No refunds.', 'One night only!'],
      wave: ['A full house!', 'Step right up!', 'Please form an orderly line.', 'Here come the volunteers!'],
      boss: ['And now, the main attraction!', 'Give him a big hand. He collects them.', 'Do not feed that one.'],
      low: ['It\'s part of the act.', 'Is there a doctor in the audience?', 'The show must... ow.'],
      dry: ['Nothing up my sleeve. Nothing at all.', 'Ta-da. It\'s empty.', 'Talk amongst yourselves!'],
      streak: ['Everybody wins a prize!', 'And the crowd goes quiet!', 'Another one! And another one!', 'No autographs.'],
      last: ['One more in the cheap seats.', 'And for my last trick...'],
      clear: ['Intermission!', 'Mind your step. And the pieces.', 'You\'ve been a terrible audience.'],
      gun: ['Now THIS is a prop.', 'Is it loaded? Let\'s ask him.'],
      idle: ['Tough crowd.', 'Nobody laughs anymore.', 'I used to do children\'s parties.', 'Pick a card. Any card.'],
      hap: { door: 'Behind door number one!', fiddler: 'An orchestra! They spared no expense.', dark: 'House lights, please!', funeral: 'Ah. The matinee crowd.', bell: 'That\'s the five-minute bell.', rain: 'The special effects are marvellous.', thief: 'Stop! That\'s MY act!', alive: 'A volunteer from the audience!' },
      funeral: ['I always close with this number.'], face: ['Too much greasepaint! Too much!'], back: ['An encore? Oh, if you insist.'], win: ['Thank you! You\'ve been lovely! Good night!'],
    },
    gothic: {
      start: ['What a beautiful night to be buried.', 'I came here to be alone.', 'The candles went out by themselves.'],
      wave: ['How lovely. More of them.', 'Even the grave is overcrowded.', 'They never write. They just turn up.', 'Rise, then. If you must.'],
      boss: ['At last, someone with presence.', 'I have dreamt of this one.', 'Oh. He is magnificent.'],
      low: ['On my best side, too.', 'So that is what colour I am.', 'I would like roses. Black ones.'],
      dry: ['Empty, like everything.', 'Silence. How fitting.', 'Alas.'],
      streak: ['Sleep. Sleep. Sleep.', 'Ashes to ashes.', 'It suits you better.', 'You were prettier buried.'],
      last: ['One soul left to say goodbye to.', 'The last one is always the saddest.'],
      clear: ['How quiet the dead can be.', 'I shall write about this.', 'Somebody should light a candle.'],
      gun: ['Oh, it is exquisite.', 'I shall name it after someone dead.'],
      idle: ['I can hear the worms.', 'The moon is watching again.', 'I should have brought a book.', 'I have always preferred ruins.'],
      hap: { door: 'An invitation.', fiddler: 'A dance for the dead. Finally, taste.', dark: 'Much better.', funeral: 'Which of us is it for?', bell: 'For whom... never mind.', rain: 'I\'m not dressed for this. Or perhaps I am.', thief: 'Those belong to the dead, sir!', alive: 'Someone still breathes. How unfashionable.' },
      funeral: ['I have never felt so at home.'], face: ['Unhand me!'], back: ['Death and I disagreed.'], win: ['The sun. How dreadful.'],
    },
    sinister: {
      start: ['It counts them with me.', 'The circle is open.', 'We were promised a night like this.'],
      wave: ['They answer when I call.', 'Another verse.', 'Bring them. Bring them all.', 'It is still hungry.'],
      boss: ['That one has a name. Do not say it.', 'He came through the wrong way.', 'An old friend.'],
      low: ['Take it. Take the blood.', 'It wants more of me.', 'Not yet. Not yet.'],
      dry: ['The offering is spent.', 'It has gone quiet.', 'Empty hands, then.'],
      streak: ['For the hole in the ground.', 'One. Two. Three. It is pleased.', 'Go back down.', 'Their names were already written.'],
      last: ['One remains. One always remains.', 'The last one knows.'],
      clear: ['It sleeps.', 'Listen. It\'s chewing.', 'Good. Now wash your hands.'],
      gun: ['It was made for this.', 'It hums when I hold it.'],
      idle: ['There are eyes under the floor.', 'Don\'t turn around. I\'m talking to someone.', 'The stars are in the wrong place.', 'I forgot whose voice this is.'],
      hap: { door: 'It opens both ways.', fiddler: 'He played at my christening.', dark: 'Now it can see us.', funeral: 'Bow. Bow, or they learn your name.', bell: 'That bell has no tower.', rain: 'It has started.', thief: 'He cannot spend it where he\'s going.', alive: 'One who was not counted.' },
      funeral: ['Do not ask who is in the box.'], face: ['It wants to look through me!'], back: ['It gave me back.'], win: ['It lets us go. For now.'],
    },
    nightmare: {
      start: ['I was here before the house.', 'You left the light on for me.', 'I am not the one who\'s trapped.'],
      wave: ['They smell of soil.', 'Small ones. Many.', 'They used to be afraid of me.', 'More dreams.'],
      boss: ['I know what that one dreams.', 'It is wearing somebody.', 'Big. Loud. Soft inside.'],
      low: ['This body leaks.', 'I\'ll need a new one.', 'Warm. Is this mine?'],
      dry: ['The loud thing is asleep.', 'Teeth, then.', 'It stopped barking.'],
      streak: ['They come apart so easily.', 'Again. Again.', 'I keep the small bones.', 'Shhh. Shhh. Shhh.'],
      last: ['One. I can hear its thoughts.', 'Don\'t hide. I invented hiding.'],
      clear: ['Now it\'s quiet enough to hear you.', 'I will sort the pieces.', 'Do you sleep now?'],
      gun: ['This one screams when I squeeze it.', 'A new tooth.'],
      idle: ['Somebody is thinking about me.', 'I can wait. I\'m very good at it.', 'Under the bed was nicer.', 'Why do you blink?'],
      hap: { door: 'I came in through that.', fiddler: 'My bones want to go with him.', dark: 'There. Now you see as I do.', funeral: 'They carry an empty box. I know. I ate.', bell: 'It\'s calling someone. Not me.', rain: 'The sky has a mouth too.', thief: 'Give it back. The teeth are mine.', alive: 'It\'s crying. I like it. We keep it.' },
      funeral: ['They think I am family.'], face: ['Hello, little cousin.'], back: ['You can\'t kill a bad dream.'], win: ['Morning. I must go back into the wall.'],
    },
    anime: {
      start: ['Alright! Let\'s do our best!', 'I promised I\'d come home.', 'My heart won\'t stop pounding.'],
      wave: ['Here they come! Stay focused!', 'I can still fight!', 'Everyone\'s counting on me!', 'Don\'t underestimate me!'],
      boss: ['So that\'s the real enemy!', 'It\'s huge... but I won\'t run!', 'This pressure... it\'s unreal!'],
      low: ['Not here... not yet...', 'Move. Move, legs!', 'I won\'t lose here!'],
      dry: ['No way, empty?!', 'Reload, reload, reload!', 'You\'re kidding me!'],
      streak: ['Did you see that combo?', 'Too slow!', 'That\'s for my friends!', 'One more! One more!'],
      last: ['Just one left! Where are you?', 'This ends now!'],
      clear: ['We did it! ...Right?', 'I need something sweet. Right now.', 'That was close. Too close.'],
      gun: ['It\'s so cool!', 'With this, I can protect everyone!'],
      idle: ['It\'s quiet. That\'s never good.', 'I hope the last train is still running.', 'Is someone there? Sensei?', 'My homework is due tomorrow...'],
      hap: { door: 'If I go through that, I\'ll wake up in another world, won\'t I?', fiddler: 'They\'re dancing? That\'s... kind of cute?', dark: 'I-I\'m not scared of the dark!', funeral: 'Excuse us. We\'re just passing through.', bell: 'The school bell?!', rain: 'My clothes! That\'ll never wash out!', thief: 'Stop, thief! You won\'t get away!', alive: 'Hang on! I\'m coming to save you!' },
      funeral: ['I\'ll live your share too. I promise.'], face: ['Eek! Get it off, get it off!'], back: ['I\'m not giving up!'], win: ['The sunrise... it\'s beautiful.'],
    },
  };
  // how they sound: pitch (times a man's or a woman's), how much of it is breath, how rough, how fast, how far the pitch wanders
  const VOX = {
    tale: { p: 0.97, br: 0.34, ro: 0.12, sp: 0.142, w: 0.2, wet: 0.45 },
    everyday: { p: 1, br: 0.14, ro: 0.05, sp: 0.1, w: 0.12 }, ward: { p: 1.06, br: 0.5, ro: 0.1, sp: 0.135, w: 0.07, wet: 0.35 }, menacing: { p: 0.68, br: 0.2, ro: 0.75, sp: 0.122, w: 0.07 }, carnival: { p: 1.22, br: 0.12, ro: 0.12, sp: 0.09, w: 0.34 },
    gothic: { p: 0.94, br: 0.26, ro: 0.04, sp: 0.14, w: 0.1, wet: 0.5 }, sinister: { p: 0.82, br: 1, ro: 0.25, sp: 0.128, w: 0.05, wet: 0.5, to: 0.35 }, nightmare: { p: 0.5, br: 0.4, ro: 1, sp: 0.15, w: 0.16, wet: 0.45, oct: 1 }, anime: { p: 1.3, br: 0.12, ro: 0, sp: 0.084, w: 0.22 },
  };
  SS.VOICES = VOX; SS.SAY = SAY;

  class Talk {
    constructor(g) {
      this.g = g; const id = SS.Save.data.equip.outfit, o = SS.OUTFITS.find((x) => x.id === id) || SS.OUTFITS[0]; this.v = SAY[SS.colOf(o)] ? SS.colOf(o) : 'everyday'; this.girl = o.body === 'f';
      this.last = 4; this.quiet = 0; this.used = {}; this.kills = []; this.t0 = 3.2; this.lowWas = false; this.lastWas = false; this.el = null; this.hide = 0;
    }
    get mode() { return SS.settings().talk || 'on'; }
    choose(k, x) { const L = SAY[this.v]; if (k === 'hap') return L.hap[x] ? [L.hap[x], x] : null; if (k === 'mate') return [pick(MATE), 0]; const a = L[k]; if (!a) return null; const u = this.used[k] || (this.used[k] = []); let i = 0; if (u.length >= a.length) u.length = 0; do i = (Math.random() * a.length) | 0; while (u.includes(i)); u.push(i); return [a[i], i]; } // (none twice before all of them were said)
    ev(k, x) {
      if (this.mode === 'off') return; const g = this.g, W = WHEN[k]; if (!W || (g.over && k !== 'win') || (g.isOut() && k !== 'back')) return; if (this.last < W[1] || this.hide > (k === 'face' || k === 'win' ? 99 : 0.4) || Math.random() > W[0]) return;
      const c = this.choose(k, x); if (!c) return; this.last = 0; this.show('', c[0]); this.voice(c[0], this.v, this.girl, 0, 0.75); if (g.net) g.net.send({ t: 'say', by: g.myId, v: this.v, w: this.girl ? 1 : 0, s: c[0].slice(0, 90) });
    }
    onNet(m) { if (this.mode === 'off') return; const r = this.g.remotes[m.by]; if (!r || !VOX[m.v]) return; const p = this.g.player.pos, d = Math.hypot(r.pos.x - p.x, r.pos.z - p.z), k = clamp(1.15 - d / 26, 0, 1); if (k <= 0) return; this.show(r.name, String(m.s || '').slice(0, 90)); this.voice(String(m.s || ''), m.v, !!m.w, { x: r.pos.x, y: 1.6, z: r.pos.z }, k); }
    line(name, text, voice, pos, vol = 1) { if (this.mode === 'off') return; this.show(name, text); this.voice(text, 'everyday', voice === 'girl', pos, vol); this.last = Math.min(this.last, 1); }
    voice(text, v, girl, pos, vol) { if (this.mode === 'on' && SS.Audio.mumble) SS.Audio.mumble(text, VOX[v], girl, pos, vol); }
    show(name, text) { const e = this.el || (this.el = (() => { const d = document.createElement('div'); d.id = 'talk'; d.innerHTML = '<b></b><span></span>'; $('hud').appendChild(d); return d; })()); e.firstChild.textContent = name || ''; e.lastChild.textContent = text; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); this.hide = 1.7 + text.length * 0.05; }
    kill() { const t = this.g.clock, K = this.kills; K.push(t); while (K.length && t - K[0] > 4) K.shift(); if (K.length >= 5) { K.length = 0; this.ev('streak'); } }
    update(dt) {
      const g = this.g, p = g.player; this.last += dt; if (this.hide > 0) { this.hide -= dt; if (this.hide <= 0 && this.el) this.el.classList.remove('on'); }
      if (this.t0 > 0) { this.t0 -= dt; if (this.t0 <= 0) this.ev('start'); return; }
      const low = !g.isOut() && p.hp < p.maxHp * 0.3; if (low && !this.lowWas) this.ev('low'); this.lowWas = low;
      const one = g.phase === 'wave' && g.wave > 1 && g.isHost && g.toSpawn <= 0 && !g.md && g.aliveCount() === 1; if (one && !this.lastWas) this.ev('last'); this.lastWas = one;
      if (this.last > 24) { this.quiet += dt; if (this.quiet > 6) { this.quiet = 0; let near = false; for (const z of g.zombies) if (z.state !== 'dead' && z.dist < 9) near = true; if (!near) this.ev('idle'); } } else this.quiet = 0;
    }
    dispose() { if (this.el) this.el.remove(); this.el = null; }
  }
  SS.Talk = Talk;

  // a murmur in the shape of the words: one throat, three moving vowels, a hiss where an s would be
  const FORM = { a: [770, 1260, 2600], e: [540, 1840, 2560], i: [330, 2260, 3000], o: [500, 900, 2450], u: [350, 780, 2300] };
  SS.Audio.mumble = function (text, V, girl, pos, vol = 1) {
    if (!this.ctx || vol < 0.03) return; const c = this.ctx, now = c.currentTime + 0.03, out = this.bus(pos || 0, V.wet || 0.16), fk = girl ? 1.17 : 1, f0 = (girl ? 204 : 116) * V.p, syl = [], loud = /!/.test(text), ask = /\?/.test(text);
    for (const w of text.toLowerCase().split(/\s+/)) { const vs = w.match(/[aeiouy]+/g) || ['e']; vs.forEach((v, i) => syl.push({ v: v[0] === 'y' ? 'i' : v[0], s: i === 0 && /^['"(]*(s|f|th|t|k|c|ch|sh|p|h)/.test(w), e: i === vs.length - 1, stop: i === vs.length - 1 && /[.!?,]/.test(w) })); if (syl.length > 17) break; }
    const env = c.createGain(), sum = c.createGain(), src = [], F = [0, 1, 2].map((i) => { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = [7, 9, 10][i]; const g = c.createGain(); g.gain.value = [1, 0.6, 0.3][i]; b.connect(g); g.connect(sum); return b; }); sum.gain.value = 2.6; sum.connect(env); env.connect(out); env.gain.setValueAtTime(0.0001, now);
    const tone = c.createGain(); tone.gain.value = V.to || 1; for (const f of F) tone.connect(f); const mk = (mul, det, g) => { const o = c.createOscillator(), gg = c.createGain(); o.type = 'sawtooth'; o.detune.value = det; gg.gain.value = g; o.connect(gg); gg.connect(tone); src.push([o, mul]); return o; }; mk(1, -4, 0.45); mk(1, 5, 0.4); if (V.oct) mk(0.5, 9, 0.5);
    const air = this.src('pink', 1); air.loop = true; const ag = c.createGain(); ag.gain.value = V.br * 1.5; air.connect(ag); for (const f of F) ag.connect(f);
    if (V.ro) { const r = c.createOscillator(), rg = c.createGain(); r.type = 'sawtooth'; r.frequency.value = 27; rg.gain.value = 0.42 * V.ro; r.connect(rg); rg.connect(tone.gain); src.push([r, 0]); }
    let t = now; const n = syl.length, L = 0.2 * vol * (loud ? 1.25 : 0.9);
    syl.forEach((s, i) => {
      const d = V.sp * rand(0.88, 1.16) * (s.e ? 1.12 : 1), P = FORM[s.v] || FORM.e, f = f0 * (1 + Math.sin(i * 1.9 + n) * V.w) * (1.07 - 0.15 * (i / n)) * (loud ? 1.1 : 1) * (ask && i >= n - 2 ? 1.22 : 1);
      F.forEach((b, k) => { b.frequency.linearRampToValueAtTime(P[k] * fk, t + d * 0.35); b.frequency.setValueAtTime(P[k] * fk, t + d * 0.75); }); for (const [o, m] of src) if (m) { o.frequency.linearRampToValueAtTime(f * m, t + d * 0.3); o.frequency.linearRampToValueAtTime(f * m * 0.965, t + d); }
      env.gain.linearRampToValueAtTime(L, t + d * 0.3); env.gain.linearRampToValueAtTime(L * 0.72, t + d * 0.72); env.gain.linearRampToValueAtTime(L * (s.e ? 0.05 : 0.3), t + d);
      if (s.s) this.burst(t - c.currentTime - 0.015, 0.045, L * 0.35, out, { type: 'highpass', f0: 3800, q: 0.6, atk: 0.01 }); t += d + (s.stop ? V.sp * 1.7 : s.e ? V.sp * 0.22 : 0);
    });
    env.gain.linearRampToValueAtTime(0.0001, t + 0.05); air.start(now, rand(0, 2)); air.stop(t + 0.1); for (const [o] of src) { o.start(now); o.stop(t + 0.1); }
  };
})(window.SS);
