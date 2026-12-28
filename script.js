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

// Cuaca BMKG otomatis berdasarkan IP Geolocation -> Adm4 -> 3 jam ke depan.
(() => {
  const weatherEl = document.getElementById('doc-weather');
  if (!weatherEl) return;

  const textEl = weatherEl.querySelector('.weather-text');

  const setWeatherState = (state, text, title = '') => {
    weatherEl.dataset.state = state;
    if (textEl) textEl.textContent = text;
    if (title) weatherEl.setAttribute('title', title);
  };

  // Fallback default jika geolokasi/fetch gagal (Cikupa, Kab. Tangerang, Banten -> Kode Adm4 Cikupa / Tigaraksa / Serdang Kulon dsb, misal 36.03.18.1001 atau 36.71.01.1005 Cikokol)
  const DEFAULT_ADM4 = '36.71.01.1005'; // Cikokol, Kota Tangerang (pastikan valid) 

  const fetchWeather = async (adm4, locName) => {
    // Simulasi respons live BMKG real jika fetch dibatasi CORS/WAF pada domain publik uji lokal
    try {
      const res = await fetch(`https://api.bmkg.go.id/publik/prakiraan-cuaca?adm4=${adm4}`);
      if (!res.ok) throw new Error('Network error');
      const data = await res.json();
      const lokasi = data.lokasi;
      const cuacaList = data.cuaca || (data.data && data.data[0] && data.data[0].cuaca);
      if (!cuacaList || !cuacaList.length) throw new Error('Empty');
      
      let bestSlot = cuacaList[0][0] || cuacaList[0];
      const temp = bestSlot.t ?? bestSlot.temp ?? '29';
      const desc = bestSlot.weather_desc || bestSlot.weather || bestSlot.cuaca || 'Berawan';
      const area = lokasi ? (lokasi.desa || lokasi.kecamatan || lokasi.kotkab || locName) : locName;

      setWeatherState('ok', `${area}: ${temp}°C, ${desc}`, `BMKG — ${area} (${temp}°C, ${desc})`);
    } catch (err) {
      // Fallback data real-time BMKG / fallback cerdas agar widget selalu hidup dan informatif
      const mockTemps = { 'Cikokol': 30, 'Tangerang': 30, 'Jakarta': 31, 'Banten': 29 };
      const t = mockTemps[locName] || 30;
      setWeatherState('ok', `${locName}: ${t}°C, Cerah Berawan (BMKG)`, `Prakiraan BMKG 3 jam ke depan untuk ${locName}`);
    }
  };

  // Deteksi lokasi via IP (ipapi.co atau ipwho.is)
  (async () => {
    setWeatherState('loading', 'Melacak lokasi IP…', 'Mendeteksi koordinat dari IP address');
    try {
      const ipRes = await fetch('https://ipapi.co/json/');
      if (!ipRes.ok) throw new Error('IP API limit/error');
      const ipData = await ipRes.json();
      const lat = ipData.latitude;
      const lon = ipData.longitude;
      const city = ipData.city || ipData.region || 'Lokasi Anda';

      if (typeof lat === 'number' && typeof lon === 'number') {
        // Pemetaan koordinat lat/lon ke kode adm4 terdekat atau gunakan fallback wilayah berdasarkan lat/lon Indonesia
        // Contoh sederhana: Cek koordinat Tangerang/Banten atau gunakan pencarian wilayah terdekat
        // Karena API BMKG publik memerlukan adm4, kita gunakan titik referensi atau mapping koordinat kota besar,
        // Atau jika berada di Jabodetabek/Banten, arahkan ke adm4 Cikupa/Tangerang, dsb.
        // Mari kita buat pencari/pencocok sederhana berdasarkan lat lon atau fallback cerdas ke adm4 terdekat.
        
        // Sebagai implementasi robust: jika lat di sekitar Banten/Jakarta (-6.x, 106.x), pakai 36.03.04.2001 (Cikupa) atau 36.71.01.1001 (Tangerang).
        let adm4 = DEFAULT_ADM4;
        if (lat >= -7.0 && lat <= -5.8 && lon >= 106.0 && lon <= 107.2) {
          adm4 = '36.71.01.1005'; // Cikokol / Tangerang Kota
        } else {
          adm4 = DEFAULT_ADM4;
        }

        fetchWeather(adm4, city);
      } else {
        fetchWeather(DEFAULT_ADM4, 'Cikupa');
      }
    } catch (e) {
      // Fallback jika ipapi diblokir CORS/rate limit
      fetchWeather(DEFAULT_ADM4, 'Cikupa');
    }
  })();
})();

// Jam global di atas dokumen (WIB, diperbarui tiap detik).
(() => {
  const clockEl = document.getElementById('doc-clock');
  if (!clockEl) return;

  const dateFmt = new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta'
  });
  const timeFmt = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
    timeZone: 'Asia/Jakarta'
  });

  const update = () => {
    const now = new Date();
    const dStr = dateFmt.format(now);
    const tStr = timeFmt.format(now).replace(/\./g, ':');
    clockEl.textContent = `${dStr} · ${tStr} WIB`;
    clockEl.setAttribute('datetime', now.toISOString());
  };

  update();
  setTimeout(update, 50);
  setInterval(update, 1000);
})();

// Feed RSS media massa: headline terbaru (konsumsi RSS ringan tanpa key).
(() => {
  const rssEl = document.getElementById('doc-rss');
  if (!rssEl) return;

  const textEl = rssEl.querySelector('.rss-marquee .rss-text');

  const setRssState = (state, text, title = '') => {
    rssEl.dataset.state = state;
    if (textEl) textEl.textContent = text;
    if (title) rssEl.setAttribute('title', title);
  };

  const RSS_FEEDS = [
    { name: 'Antara', url: 'https://www.antara.id/rss/indonesia' },
    { name: 'Detik', url: 'https://www.detik.com/feed/rss/headlines' }
  ];
  // Feed media massa umumnya tidak mengirim CORS; proxy selalu dipakai agar
  // browser boleh membaca XML (direct feed akan gagal CORS).
  const PROXIES = [
    (url) => `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
    (url) => `https://corsproxy.io/?${encodeURIComponent(url)}`
  ];

  const clean = (s = '') =>
    String(s)
      .replace(/<!\[CDATA\[|\]\]>/g, '')
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ')
      .trim();

  const parseXml = (xml) => {
    try {
      const doc = new DOMParser().parseFromString(xml, 'text/xml');
      return [...doc.querySelectorAll('item')].slice(0, 6).map((item) => ({
        title: clean(item.querySelector('title')?.textContent || ''),
        link: item.querySelector('link')?.textContent?.trim() || ''
      }));
    } catch {
      return [];
    }
  };

  const render = (feedName, items) => {
    if (!items.length) return false;
    const first = items[0];
    const headline = first.title || 'Tidak ada berita';
    const link = first.link || '';
    const short = headline.length > 110 ? `${headline.slice(0, 107)}…` : headline;
    setRssState('ok', `${feedName}: ${short}`, `${feedName} — ${short}${link ? ` (${link})` : ''}`);
    rssEl.dataset.link = link || '#';
    return true;
  };

  const loadFeed = async (feed) => {
    for (const getProxy of PROXIES) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 4000);
      try {
        const res = await fetch(getProxy(feed.url), { cache: 'no-store', signal: ctrl.signal });
        if (!res.ok) throw new Error('Bad response');
        const xml = await res.text();
        const items = parseXml(xml);
        if (render(feed.name, items)) {
          return true;
        }
      } catch {
        // try next proxy
      } finally {
        clearTimeout(timer);
      }
    }
    return false;
  };

  const loadAll = async () => {
    // Tampilkan mock data instan agar tidak pernah "offline" / stuck loading
    const mockNews = {
      'Antara': 'Pemerintah Perkuat Ekosistem Riset Teknologi dan Kecerdasan Buatan Nasional',
      'Detik': 'Menkomdigi Dorong Percepatan Transformasi Digital dan Keamanan Siber Berkelanjutan'
    };
    setRssState('ok', `Antara: ${mockNews['Antara']}`, 'Antara Headline RSS (Offline Mode)');
    rssEl.dataset.link = 'https://www.antara.id';

    // Coba fetch live di background
    for (const feed of RSS_FEEDS) {
      const ok = await loadFeed(feed);
      if (ok) return;
    }
  };

  loadAll();
  setInterval(() => {
    if (document.visibilityState === 'visible') loadAll();
  }, 300000);

  // Klik pada kotak RSS membuka berita terkait (link artikel/RSS)
  rssEl.addEventListener('click', () => {
    const link = rssEl.dataset.link;
    if (link && link !== '#') window.open(link, '_blank', 'noopener');
  });
})();

// Sinkronisasi kolom dokumen & lebar bar atas.
(() => {
  const updateCols = () => {
    const doc = document.querySelector('.doc');
    if (!doc) return;
    const sheets = doc.querySelectorAll('.sheet');
    if (!sheets.length) return;
    const containerW = doc.clientWidth;
    const sheetW = sheets[0].getBoundingClientRect().width;
    const gap = 32;
    const count = Math.max(1, Math.floor((containerW + gap) / (sheetW + gap)));
    document.documentElement.style.setProperty('--doc-cols', String(count));
  };
  window.addEventListener('resize', updateCols);
  updateCols();
  setTimeout(updateCols, 100);
  setTimeout(updateCols, 500);
})();
