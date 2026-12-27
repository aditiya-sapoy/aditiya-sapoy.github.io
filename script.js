// Tautan eksternal dibuka di tab baru, dengan aman.
document.querySelectorAll('a[href^="http"]').forEach(a => {
  if (a.origin !== location.origin) {
    a.target = '_blank';
    a.rel = 'noopener';
  }
});

// Cegah hash URL (#lembar-1 dst) muncul di address bar saat tautan internal diklik.
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const id = a.getAttribute('href').slice(1);
    const target = document.getElementById(id);
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth' });
    }
  });
});

// Mode terang / gelap — satu tombol global di atas dokumen.
(() => {
  const root = document.documentElement;
  const toggles = document.querySelectorAll('.theme-toggle');
  if (!toggles.length) return;

  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const current = () => root.dataset.theme || (media.matches ? 'dark' : 'light');

  const render = () => {
    const dark = current() === 'dark';
    toggles.forEach(toggle => {
      const label = toggle.querySelector('.theme-label');
      if (label) label.textContent = dark ? 'Terang' : 'Gelap';
      toggle.setAttribute('aria-label', dark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap');
    });
  };

  toggles.forEach(toggle => {
    toggle.addEventListener('click', () => {
      const next = current() === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (e) {}
      render();
    });
  });

  if (media.addEventListener) media.addEventListener('change', render);
  render();
})();

// Live Community — angka online + strip avatar dari widget JSON Discord.
// Bot disaring agar angka "online" jujur. Bila pembaruan berkala gagal,
// angka dan strip terakhir yang valid dipertahankan.
(() => {
  const items = Array.from(document.querySelectorAll('[data-discord-widget]'));
  if (!items.length) return;

  const BOT_NAMES = new Set([
    'ActivityRank', 'Appy', 'Application Form', 'Arcane', 'Automation', 'Automaton',
    'Bot', 'Carl-bot', 'Confessions', 'Craig', 'Daily Quotes', 'DISBOARD', 'Dyno',
    'Fibo', 'Forms', 'Gachapon', 'Giveaway Boat', 'Greet', 'imgnAI', 'Inactive User',
    'Invite Tracker', 'Jockie Music', 'JuniperBot', 'Lofi Radio', 'Make it a Quote',
    'MEE6', 'ModMail', 'Mudae', 'Myuu', 'NQN', 'OwO', 'PokéMeow', 'QuickVids',
    'reaction bot 🎉', 'RinBot', 'Sapphire', 'ServerStats', 'Statbot', 'TempVoice',
    'TTS Bot', 'WaifuGame', 'Wick'
  ]);
  const STATUS_ORDER = { online: 0, idle: 1, dnd: 2, offline: 3 };
  const STATUS_LABEL = { online: 'online', idle: 'idle', dnd: 'jangan diganggu', offline: 'offline' };
  const AVATAR_PREFIX = 'https://cdn.discordapp.com/widget-avatars/';
  const MAX_FACES = 5;
  const REFRESH_MS = 60000;

  // Waktu pembaruan selalu ditampilkan dalam WIB (UTC+7) agar konsisten.
  const timeFmt = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
    timeZone: 'Asia/Jakarta'
  });
  const fullFmt = new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'long',
    timeStyle: 'medium',
    timeZone: 'Asia/Jakarta'
  });
  const clock = date => `${timeFmt.format(date).replace(/\./g, ':')} WIB`;

  const setUpdated = (item, text, date, title) => {
    const el = item.querySelector('[data-live-updated]');
    if (!el) return;
    el.textContent = text;
    if (date) el.dateTime = date.toISOString();
    if (title) el.title = title;
  };

  const isBot = name => BOT_NAMES.has(name) || /^Jockie Music \(\d+\)$/.test(name);
  const cleanText = value => (typeof value === 'string' ? value.trim().slice(0, 60) : '');

  const memberLabel = m => {
    const name = cleanText(m.username) || 'anggota';
    const status = STATUS_LABEL[m.status] || 'online';
    const game = m.game && typeof m.game.name === 'string' ? cleanText(m.game.name) : '';
    return game ? `${name} — ${status} · ${game}` : `${name} — ${status}`;
  };

  const buildStrip = (item, humans) => {
    const strip = item.querySelector('[data-live-strip]');
    if (!strip) return;
    strip.textContent = '';

    if (!humans.length) {
      const empty = document.createElement('span');
      empty.className = 'live-more';
      empty.textContent = 'Belum ada anggota yang tampil di widget.';
      strip.appendChild(empty);
      strip.hidden = false;
      return;
    }

    const faces = document.createElement('span');
    faces.className = 'live-faces';
    humans.slice(0, MAX_FACES).forEach(m => {
      const label = memberLabel(m);
      const face = document.createElement('span');
      face.className = 'live-face';
      face.title = label;
      face.setAttribute('role', 'img');
      face.setAttribute('aria-label', label);

      const initial = document.createElement('span');
      initial.className = 'live-initial';
      initial.setAttribute('aria-hidden', 'true');
      initial.textContent = (Array.from(cleanText(m.username) || '?')[0] || '?').toUpperCase();
      face.appendChild(initial);

      const url = typeof m.avatar_url === 'string' && m.avatar_url.startsWith(AVATAR_PREFIX) ? m.avatar_url : '';
      if (url) {
        const img = document.createElement('img');
        img.src = url;
        img.alt = '';
        img.loading = 'lazy';
        img.decoding = 'async';
        img.referrerPolicy = 'no-referrer';
        // Avatar gagal dimuat → huruf awal tetap tampil.
        img.addEventListener('error', () => img.remove());
        face.appendChild(img);
      }
      faces.appendChild(face);
    });
    strip.appendChild(faces);

    const rest = humans.length - Math.min(humans.length, MAX_FACES);
    if (rest > 0) {
      const more = document.createElement('span');
      more.className = 'live-more';
      more.textContent = `+ ${rest} anggota lainnya`;
      strip.appendChild(more);
    }
    strip.hidden = false;
  };

  const setState = (item, state, count) => {
    const num = item.querySelector('[data-live-count]');
    const note = item.querySelector('[data-live-note]');
    const stat = item.querySelector('.live-stat');
    const strip = item.querySelector('[data-live-strip]');
    item.dataset.state = state;

    if (state === 'ok') {
      const filtered = item.dataset.counted === 'members';
      item.dataset.stale = 'false';
      if (num) num.textContent = String(count);
      if (note) note.textContent = filtered ? 'tanpa bot' : 'dari widget';
      if (stat) stat.title = `Widget Discord: ${count} anggota online (${filtered ? 'tanpa bot' : 'termasuk bot'}); daftar dari widget bisa terbatas`;
    } else if (state === 'error') {
      delete item.dataset.stale;
      if (num) num.textContent = '—';
      if (note) note.textContent = 'tidak tersedia';
      if (strip) strip.hidden = true;
      if (stat) stat.removeAttribute('title');
    } else {
      delete item.dataset.stale;
      if (num) num.textContent = '—';
      if (note) note.textContent = 'memuat…';
      if (stat) stat.removeAttribute('title');
    }
  };

  const load = async item => {
    const id = item.dataset.discordWidget || '';
    if (!/^\d{17,20}$/.test(id)) return;
    try {
      const res = await fetch(`https://discord.com/api/guilds/${id}/widget.json`, {
        mode: 'cors',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        cache: 'no-store'
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      const raw = Array.isArray(data.members) ? data.members : [];
      const humans = raw
        .filter(m => m && typeof m.username === 'string' && !isBot(m.username) && m.status !== 'offline')
        .sort((a, b) => (STATUS_ORDER[a.status] ?? 3) - (STATUS_ORDER[b.status] ?? 3));

      let count;
      if (raw.length) {
        count = humans.length;
        item.dataset.counted = 'members';
      } else if (Number.isInteger(data.presence_count)) {
        count = data.presence_count;
        item.dataset.counted = 'presence';
      } else {
        throw new Error('Data widget kosong');
      }

      const now = new Date();
      item._liveAt = now;
      setState(item, 'ok', count);
      setUpdated(
        item,
        `Diperbarui ${clock(now)}`,
        now,
        `Data widget Discord diperbarui ${fullFmt.format(now)} WIB`
      );
      if (item.dataset.counted === 'members') {
        const sig = [count, ...humans.slice(0, MAX_FACES).map(m =>
          [m.username, m.status, m.game && m.game.name || '', m.avatar_url || ''].join('|')
        )].join('~');
        if (item._liveSig !== sig) {
          item._liveSig = sig;
          buildStrip(item, humans);
        }
      } else {
        const strip = item.querySelector('[data-live-strip]');
        if (strip) strip.hidden = true;
      }
    } catch (err) {
      // Pembaruan berkala gagal: biarkan angka dan strip terakhir yang masih valid,
      // tetapi perbarui keterangan waktu agar kegagalan terlihat.
      const now = new Date();
      if (item.dataset.state === 'ok') {
        const last = item._liveAt;
        item.dataset.stale = 'true';
        setUpdated(
          item,
          `Gagal memperbarui ${clock(now)} — menampilkan data ${last ? clock(last) : 'terakhir'}`,
          now,
          `Pembaruan gagal ${fullFmt.format(now)} WIB; data terakhir ${last ? `${fullFmt.format(last)} WIB` : 'tidak diketahui'}`
        );
      } else {
        setState(item, 'error');
        setUpdated(
          item,
          `Gagal memuat ${clock(now)} — widget tidak tersedia`,
          now,
          `Widget tidak dapat dimuat pada ${fullFmt.format(now)} WIB`
        );
      }
    }
  };

  items.forEach(item => {
    item.dataset.state = 'loading';
    setState(item, 'loading');
    load(item);
  });

  let lastLoad = Date.now();
  const refresh = () => {
    lastLoad = Date.now();
    items.forEach(load);
  };
  setInterval(() => {
    if (document.visibilityState === 'visible') refresh();
  }, REFRESH_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && Date.now() - lastLoad > REFRESH_MS) refresh();
  });
})();
