const cover = document.getElementById('cover');
const mainContent = document.getElementById('main-content');
const openBtn = document.getElementById('open-btn');
const guestNameEl = document.getElementById('guest-name');

const bgMusic = document.getElementById('bg-music');
const musicToggle = document.getElementById('music-toggle');
let isPlaying = false;

// Baca nama tamu dari URL: ?to=Bapak+Widadi+%26+Keluarga atau ?to=Bapak%20Widadi
const params = new URLSearchParams(window.location.search);
const rawGuestParam = params.get('to');
const initialGuest = rawGuestParam && rawGuestParam.trim() !== ''
  ? rawGuestParam.trim()
  : 'Keluarga & Kerabat Terkasih';

guestNameEl.textContent = initialGuest;

// Pelacakan ke Google Sheets via Apps Script (tidak mengubah tampilan visual)
const TRACK_URL = 'https://script.google.com/macros/s/AKfycbwxqPQzsqluTplKGLzr369i6qA6-ad1_EZn2jvhOjtz_m_si0pznHvQX0qMr5FBF3xb/exec';

function sendToSheet(payload) {
  if (!TRACK_URL || TRACK_URL.includes('TEMPEL_')) return;
  try {
    fetch(TRACK_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
    }).catch(() => {});
  } catch {
    // Abaikan error jaringan agar pengalaman tamu tidak terganggu
  }
}

function trackOpenOnce(guestName) {
  const safeGuest = (guestName && guestName.trim()) ? guestName.trim() : 'Keluarga & Kerabat Terkasih';
  const sessionKey = `memule_opened_v1_${safeGuest}`;
  if (!sessionStorage.getItem(sessionKey)) {
    sessionStorage.setItem(sessionKey, '1');
    sendToSheet({
      type: 'open',
      guest: safeGuest,
      sessionId: Math.random().toString(36).slice(2, 10),
    });
  }
}

// Catat pembukaan halaman (1x per nama tamu per sesi tab browser)
trackOpenOnce(initialGuest);

// Buka undangan + putar musik Ave Maria
openBtn.addEventListener('click', async () => {
  cover.classList.add('fade-out');
  mainContent.classList.remove('hidden');
  musicToggle.classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // Pastikan juga tercatat dengan nama yang tampil di sampul
  trackOpenOnce(guestNameEl.textContent || initialGuest);

  try {
    bgMusic.volume = 0.45;
    await bgMusic.play();
    isPlaying = true;
    musicToggle.textContent = '♪ Musik: ON';
  } catch {
    isPlaying = false;
    musicToggle.textContent = '♪ Putar Musik';
  }
});

// Kontrol musik
musicToggle.addEventListener('click', async () => {
  if (isPlaying) {
    bgMusic.pause();
    isPlaying = false;
    musicToggle.textContent = '♪ Putar Musik';
  } else {
    try {
      await bgMusic.play();
      isPlaying = true;
      musicToggle.textContent = '♪ Musik: ON';
    } catch {
      musicToggle.textContent = '♪ Gagal Putar';
    }
  }
});

// Hitung mundur ke Selasa, 5 Januari 2027 pukul 19.00 WIB
const targetDate = new Date('2027-01-05T19:00:00+07:00').getTime();

function updateCountdown() {
  const now = new Date().getTime();
  const distance = targetDate - now;

  if (distance <= 0) {
    document.getElementById('days').textContent = '00';
    document.getElementById('hours').textContent = '00';
    document.getElementById('minutes').textContent = '00';
    document.getElementById('seconds').textContent = '00';
    return;
  }

  document.getElementById('days').textContent = String(Math.floor(distance / (1000 * 60 * 60 * 24))).padStart(2, '0');
  document.getElementById('hours').textContent = String(Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))).padStart(2, '0');
  document.getElementById('minutes').textContent = String(Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60))).padStart(2, '0');
  document.getElementById('seconds').textContent = String(Math.floor((distance % (1000 * 60)) / 1000)).padStart(2, '0');
}

updateCountdown();
setInterval(updateCountdown, 1000);

// Salin alamat
const copyBtn = document.getElementById('copy-address-btn');
const copyFeedback = document.getElementById('copy-feedback');
const fullAddress =
  'Rumah Tabon Wasisto - Jl. Sambisari Jl. Utama Kebonagung No. 31, Kebon Arung, Tridadi, Kec. Sleman, Kabupaten Sleman, Daerah Istimewa Yogyakarta 55511';

copyBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(fullAddress);
    copyFeedback.textContent = 'Alamat berhasil disalin.';
  } catch {
    copyFeedback.textContent = 'Gagal menyalin otomatis, silakan salin manual.';
  }
  setTimeout(() => {
    copyFeedback.textContent = '';
  }, 3000);
});

// Simpan ke Google Calendar
const calendarBtn = document.getElementById('calendar-btn');
const calTitle = encodeURIComponent('Misa Memule 2 Tahun - Sdr. Eduardus Giri Warih Lumaksita');
const calDetails = encodeURIComponent(
  'Misa Memule 2 Tahun wafatnya Saudara Eduardus Giri Warih Lumaksita.\nDipimpin oleh: Rm. Emanuel Graha Lisanta, Pr.\nMengundang: Keluarga Besar Bapak Antonius Yudhi Sulistyo.'
);
const calLocation = encodeURIComponent(fullAddress);
calendarBtn.href = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${calTitle}&dates=20270105T120000Z/20270105T140000Z&details=${calDetails}&location=${calLocation}`;

// Helper escape HTML (dipakai oleh daftar tamu massal & ucapan)
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Panel pembuat link share khusus pengirim (?admin=1 atau #admin)
const sharePanel = document.getElementById('share-panel');
const guestInput = document.getElementById('guest-input');
const generateBtn = document.getElementById('generate-link-btn');
const shareResult = document.getElementById('share-result');
const copyShareBtn = document.getElementById('copy-share-btn');
const waShareBtn = document.getElementById('wa-share-btn');

const isAdminMode = params.get('admin') === '1' || window.location.hash === '#admin';
if (isAdminMode && sharePanel) {
  sharePanel.classList.remove('hidden');
  if (rawGuestParam) guestInput.value = rawGuestParam.trim();
}

function buildSharePayload(name) {
  const cleanName = name.trim() || 'Keluarga & Kerabat Terkasih';
  const baseUrl = `${window.location.origin}${window.location.pathname}`;
  const inviteUrl = `${baseUrl}?to=${encodeURIComponent(cleanName)}`;
        const text = [
        'Selamat sore.',
        'Kepada Yth. Bapak/Ibu/Saudara/i',
        `*${cleanName}*`,
        '',
        'Dengan penuh iman dan kerendahan hati, kami bermaksud mengundang Bapak/Ibu/Saudara/i untuk berkenan hadir dalam *Misa Memule 2 Tahun* wafatnya saudara kami tercinta, *Sdr. Eduardus Giri Warih Lumaksita*.',
        '',
        'Klik tautan berikut untuk langsung membuka undangan:',
        inviteUrl,
        '',
        'Atas perhatian, doa, dan kehadiran Bapak/Ibu/Saudara/i, kami mengucapkan terima kasih. Berkah Dalem.'
      ].join('\n');

  return { cleanName, inviteUrl, text };
}

function refreshShareOutput() {
  const { cleanName, inviteUrl, text } = buildSharePayload(guestInput.value);
  shareResult.value = text;
  waShareBtn.href = `https://wa.me/?text=${encodeURIComponent(text)}`;
  guestNameEl.textContent = cleanName;
  return inviteUrl;
}

generateBtn?.addEventListener('click', () => {
  refreshShareOutput();
});

copyShareBtn?.addEventListener('click', async () => {
  const { text } = buildSharePayload(guestInput.value);
  shareResult.value = text;
  try {
    await navigator.clipboard.writeText(text);
    copyShareBtn.textContent = 'Tersalin!';
    setTimeout(() => {
      copyShareBtn.textContent = 'Salin Teks & Link';
    }, 2000);
  } catch {
    shareResult.select();
  }
});

// Daftar tamu massal dari tamu.json + cek cepat + penanda terkirim
const guestSelect = document.getElementById('guest-select');
const loadJsonBtn = document.getElementById('load-json-btn');
const downloadCsvBtn = document.getElementById('download-csv-btn');
const bulkListEl = document.getElementById('bulk-list');

const SENT_KEY = 'memule_sent_guests_v1';
const sentSet = new Set(JSON.parse(localStorage.getItem(SENT_KEY) || '[]'));

let generatedRows = [];

function populateGuestSelect(names) {
  if (!guestSelect) return;
  guestSelect.innerHTML =
    '<option value="">-- Pilih nama tamu untuk cek cepat --</option>' +
    names
      .map((name, i) => `<option value="${i}">${escapeHtml(name)}</option>`)
      .join('');
}

function renderBulkList(names) {
  generatedRows = names
    .map((n) => String(n).trim())
    .filter(Boolean)
    .map((name) => {
      const payload = buildSharePayload(name);
      return {
        name: payload.cleanName,
        url: payload.inviteUrl,
        text: payload.text,
        waUrl: `https://wa.me/?text=${encodeURIComponent(payload.text)}`,
      };
    });

  populateGuestSelect(generatedRows.map((r) => r.name));

  if (!bulkListEl) return;
  if (generatedRows.length === 0) {
    bulkListEl.innerHTML = '<p class="wish-empty">Daftar nama kosong.</p>';
    return;
  }

  bulkListEl.innerHTML = generatedRows
    .map((row, idx) => {
      const isSent = sentSet.has(row.name);
      return `
      <div class="bulk-item">
        <div>
          <strong>${idx + 1}. ${escapeHtml(row.name)}</strong>
          <small class="bulk-url">${escapeHtml(row.url)}</small>
        </div>
        <div class="bulk-item-actions">
          <button type="button" class="btn-secondary btn-sm copy-row-btn" data-idx="${idx}">Salin</button>
          <a href="${row.waUrl}" target="_blank" rel="noopener noreferrer" class="btn-primary btn-sm wa-row-link" data-idx="${idx}">
            ${isSent ? 'WA ✓' : 'WA'}
          </a>
        </div>
      </div>
    `;
    })
    .join('');
}

loadJsonBtn?.addEventListener('click', async () => {
  try {
    const res = await fetch('tamu.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('Gagal memuat tamu.json');
    const names = await res.json();
    renderBulkList(Array.isArray(names) ? names : []);
  } catch {
    const manualNames = guestInput.value
      .split(/\r?\n|,/)
      .map((s) => s.trim())
      .filter(Boolean);
    renderBulkList(manualNames);
  }
});

guestSelect?.addEventListener('change', () => {
  const idx = Number(guestSelect.value);
  if (Number.isNaN(idx) || !generatedRows[idx]) return;
  const row = generatedRows[idx];
  guestInput.value = row.name;
  guestNameEl.textContent = row.name;
  shareResult.value = row.text;
  waShareBtn.href = row.waUrl;
});

bulkListEl?.addEventListener('click', async (e) => {
  const copyBtn = e.target.closest('.copy-row-btn');
  if (copyBtn) {
    const row = generatedRows[Number(copyBtn.dataset.idx)];
    if (!row) return;
    try {
      await navigator.clipboard.writeText(row.text);
      copyBtn.textContent = 'Tersalin';
      setTimeout(() => (copyBtn.textContent = 'Salin'), 1500);
    } catch {}
    return;
  }

  const waLink = e.target.closest('.wa-row-link');
  if (waLink) {
    const row = generatedRows[Number(waLink.dataset.idx)];
    if (!row) return;
    sentSet.add(row.name);
    localStorage.setItem(SENT_KEY, JSON.stringify([...sentSet]));
    waLink.textContent = 'WA ✓';
  }
});

downloadCsvBtn?.addEventListener('click', () => {
  if (generatedRows.length === 0) return;
  const escapeCsv = (val) => `"${String(val).replaceAll('"', '""')}"`;
  const lines = [
    ['Nama Tamu', 'Link Undangan', 'Pesan WhatsApp'].map(escapeCsv).join(','),
    ...generatedRows.map((r) => [r.name, r.url, r.text].map(escapeCsv).join(',')),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'daftar-undangan-memule.csv';
  a.click();
  URL.revokeObjectURL(a.href);
});

// Ucapan & Doa (tersimpan di localStorage perangkat masing-masing + dikirim ke Google Sheets)
const wishForm = document.getElementById('wish-form');
const wishNameInput = document.getElementById('wish-name');
const wishMessageInput = document.getElementById('wish-message');
const wishListEl = document.getElementById('wish-list');

const WISHES_STORAGE_KEY = 'memule_eduardus_wishes_v1';

// Isi otomatis kolom nama dari parameter ?to= jika ada
if (rawGuestParam && rawGuestParam.trim() !== '') {
  wishNameInput.value = rawGuestParam.trim();
}

function getWishes() {
  try {
    return JSON.parse(localStorage.getItem(WISHES_STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveWishes(wishes) {
  localStorage.setItem(WISHES_STORAGE_KEY, JSON.stringify(wishes));
}

function renderWishes() {
  const wishes = getWishes();
  if (wishes.length === 0) {
    wishListEl.innerHTML = '<p class="wish-empty">Belum ada ucapan. Jadilah yang pertama mengirimkan doa.</p>';
    return;
  }

  wishListEl.innerHTML = wishes
    .map(
      (wish) => `
      <div class="wish-item">
        <div class="wish-item-header">
          <strong>${escapeHtml(wish.name)}</strong>
          <small>${escapeHtml(wish.date)}</small>
        </div>
        <p>${escapeHtml(wish.message)}</p>
      </div>
    `
    )
    .join('');
}

wishForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = wishNameInput.value.trim();
  const message = wishMessageInput.value.trim();
  if (!name || !message) return;

  const now = new Date();
  const dateLabel = now.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const wishes = getWishes();
  wishes.unshift({ name, message, date: dateLabel });
  saveWishes(wishes);

  sendToSheet({
    type: 'wish',
    guest: guestNameEl.textContent || initialGuest,
    name,
    message,
  });

  wishMessageInput.value = '';
  renderWishes();
});

renderWishes();
