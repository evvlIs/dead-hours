// DEAD HOURS — text chat for online rooms. Guests send to the host, the host relays to everyone.
// Enter or T opens the input in a match (Enter sends, Esc cancels); in the lobby the box is always open.
(function (SS) {
  const MAX = 120, KEEP = 40;
  const clean = (s) => String(s || '').replace(/[<>&"']/g, '').replace(/\s+/g, ' ').trim().slice(0, MAX);
  const Chat = SS.Chat = {
    typing: false, lines: [],
    init() {
      const box = this.box = document.createElement('div'); box.id = 'chat'; box.className = 'hidden';
      box.innerHTML = '<div class="head">💬 ROOM CHAT</div><div class="hint">Press Enter or T to chat</div><div class="log"></div><div class="row"><input maxlength="' + MAX + '" placeholder="Say something… (Enter)" autocomplete="off" enterkeyhint="send"><button title="Send">➤</button></div><button class="open" title="Chat">💬</button>';
      document.body.appendChild(box);
      this.log = box.querySelector('.log'); this.input = box.querySelector('input');
      const send = () => { const t = clean(this.input.value); this.input.value = ''; if (t) this.send(t); if (this.inGame()) this.close(); };
      box.querySelector('.row button').addEventListener('click', send);
      box.querySelector('.open').addEventListener('click', () => this.open());
      // capture phase: while typing, no key reaches the game
      addEventListener('keydown', (e) => {
        if (!SS.Net.active) return;
        if (this.typing) {
          e.stopImmediatePropagation();
          if (e.key === 'Enter') { e.preventDefault(); send(); }
          else if (e.key === 'Escape' && this.inGame()) { e.preventDefault(); this.close(); }
          return;
        }
        if (this.inGame() && (e.key === 'Enter' || e.code === 'KeyT') && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); this.open(); }
      }, true);
      this.input.addEventListener('focus', () => { this.typing = true; box.classList.add('typing'); const g = SS.debug && SS.debug.game; if (g) { g.keys = {}; g.firing = false; } });
      this.input.addEventListener('blur', () => { this.typing = false; box.classList.remove('typing'); });
      setInterval(() => this.refresh(), 500);
    },
    inGame() { return !!(SS.debug && SS.debug.game && !SS.debug.game.over); },
    open() { this.typing = true; this.box.classList.add('typing'); const g = SS.debug && SS.debug.game; if (g) { g.keys = {}; g.firing = false; } this.input.focus(); },
    close() { this.typing = false; this.box.classList.remove('typing'); this.input.blur(); },
    refresh() { // visible only in an online room; faded during a match unless something new arrived
      const on = SS.Net.active;
      this.box.classList.toggle('hidden', !on);
      this.box.classList.toggle('ingame', on && this.inGame());
      if (!on && this.lines.length) { this.lines = []; this.render(); }
      const now = Date.now();
      this.log.querySelectorAll('p').forEach((p) => p.classList.toggle('old', now - +p.dataset.t > 9000));
    },
    // local player sends
    send(text) {
      const N = SS.Net, name = N.me().name;
      if (N.isHost) { this.show(name, text, true); N.send({ t: 'chat', from: name, text }); }
      else { this.show(name, text, true); N.send({ t: 'chat', text }); }
    },
    // host got a line from a guest: show it and pass it on to everyone else
    fromGuest(id, text) {
      const N = SS.Net, t = clean(text); if (!t) return;
      const name = (N.players[id] && N.players[id].name) || 'Survivor';
      this.show(name, t); N.sendExcept(id, { t: 'chat', from: name, text: t });
    },
    show(from, text, mine, system) {
      this.lines.push({ from: clean(from).slice(0, 14), text: clean(text), mine, system, t: Date.now() });
      if (this.lines.length > KEEP) this.lines.shift();
      this.render();
      if (!mine && SS.Audio && SS.Audio.tink) SS.Audio.tink();
    },
    system(text) { this.show('', text, false, true); },
    render() {
      if (!this.log) return;
      this.log.innerHTML = this.lines.map((l) => l.system ? `<p class="sys" data-t="${l.t}">${l.text}</p>` : `<p class="${l.mine ? 'me' : ''}" data-t="${l.t}"><b>${l.from}:</b> ${l.text}</p>`).join('');
      this.log.scrollTop = this.log.scrollHeight;
    },
  };
  addEventListener('DOMContentLoaded', () => Chat.init());
  if (document.readyState !== 'loading') Chat.init();
})(window.SS);
