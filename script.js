/* ==========================================
   1. ANA ÇEKİRDEK SİSTEMİ
   ========================================== */
const FIREBASE_DB_URL = "https://deneme-3439a-default-rtdb.firebaseio.com";
const _SECRET_CODES = [48, 51, 49, 48, 50, 55];

const music = document.getElementById("bgmusic");
const musicTag = document.getElementById("musicTag");
const isMobile = window.innerWidth <= 768;
let isAppUnlocked = false;
let countersStarted = false;

function escapeNoteHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/\n/g, "<br>");
}

function formatClock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

function formatAudioTime(sec) {
  if (!isFinite(sec) || sec < 0) return "00:00";
  const total = Math.floor(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function compressImageToDataUrl(file, maxSide = 960, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w > maxSide || h > maxSide) {
          if (w > h) {
            h = Math.round((h * maxSide) / w);
            w = maxSide;
          } else {
            w = Math.round((w * maxSide) / h);
            h = maxSide;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject;
      img.src = ev.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/* EFEKTLER */
function spawnBurst(x, y) {
  const icons = ["❤️", "💖", "✨", "💕", "🥰"];
  const count = isMobile ? 7 : 12;
  for (let i = 0; i < count; i++) {
    const el = document.createElement("span");
    el.className = "burst-heart";
    el.innerText = icons[i % icons.length];
    const angle = ((Math.PI * 2) / count) * i;
    const dist = 45 + Math.random() * 55;
    el.style.left = x + "px";
    el.style.top = y + "px";
    el.style.setProperty("--dx", Math.cos(angle) * dist + "px");
    el.style.setProperty("--dy", Math.sin(angle) * dist + "px");
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 900);
  }
}

function triggerFireworks(burstCount = 7) {
  const layer = document.getElementById("fireworksLayer");
  if (!layer) return;
  const palette = ["#ff5f9d", "#ffd166", "#00bbf9", "#80ed99", "#ff9bc8", "#c77dff", "#ffffff"];

  for (let b = 0; b < burstCount; b++) {
    setTimeout(() => {
      const cx = ((14 + Math.random() * 72) * window.innerWidth) / 100;
      const cy = ((16 + Math.random() * 52) * window.innerHeight) / 100;
      const sparks = isMobile ? 16 : 24;
      const color = palette[b % palette.length];

      for (let i = 0; i < sparks; i++) {
        const sp = document.createElement("span");
        sp.className = "firework-spark";
        const angle = ((Math.PI * 2) / sparks) * i + Math.random() * 0.25;
        const radius = 65 + Math.random() * 95;
        sp.style.left = cx + "px";
        sp.style.top = cy + "px";
        sp.style.background = i % 3 === 0 ? palette[(b + i) % palette.length] : color;
        sp.style.boxShadow = `0 0 10px ${sp.style.background}`;
        sp.style.setProperty("--fx", Math.cos(angle) * radius + "px");
        sp.style.setProperty("--fy", Math.sin(angle) * radius + "px");
        layer.appendChild(sp);
        setTimeout(() => sp.remove(), 1200);
      }
    }, b * 240);
  }
}

function spawnConfetti(count = 24) {
  const colors = ["#ff5f9d", "#ffd166", "#ff9bc8", "#80ed99", "#a0c4ff", "#ffffff"];
  for (let i = 0; i < count; i++) {
    const piece = document.createElement("div");
    piece.className = "confetti-piece";
    piece.style.left = Math.random() * 100 + "vw";
    piece.style.background = colors[i % colors.length];
    piece.style.animationDuration = 1.6 + Math.random() * 1.3 + "s";
    piece.style.animationDelay = Math.random() * 0.25 + "s";
    document.body.appendChild(piece);
    setTimeout(() => piece.remove(), 3100);
  }
}

function spawnShootingStar() {
  const star = document.createElement("div");
  star.className = "shooting-star";
  star.style.top = Math.random() * 45 + "vh";
  star.style.left = 55 + Math.random() * 45 + "vw";
  document.body.appendChild(star);
  setTimeout(() => star.remove(), 1450);
}

/* HIZLI MENÜ & TEMA */
function toggleControlMenu(e) {
  if (e) e.stopPropagation();
  const box = document.getElementById("controlMenuDropdown");
  if (box) box.classList.toggle("hidden-menu");
}

document.addEventListener("click", (e) => {
  const menu = document.getElementById("controlMenuDropdown");
  const btn = document.getElementById("menuToggleBtn");
  if (menu && btn && !menu.contains(e.target) && !btn.contains(e.target)) {
    menu.classList.add("hidden-menu");
  }
});

const THEMES = [
  "radial-gradient(circle at 15% 15%, #2b0f26 0%, #140818 48%, #09040e 100%)",
  "radial-gradient(circle at 15% 15%, #0f2942 0%, #091326 50%, #040711 100%)",
  "radial-gradient(circle at 15% 15%, #2d1438 0%, #160924 50%, #080310 100%)",
  "radial-gradient(circle at 15% 15%, #3b1322 0%, #1c0812 50%, #0a0307 100%)"
];
let currentThemeIdx = 0;

function temaDegistir() {
  currentThemeIdx = (currentThemeIdx + 1) % THEMES.length;
  document.body.style.background = THEMES[currentThemeIdx];
}

let starFast = false;
function toggleStarSpeed() {
  starFast = !starFast;
  const stars = document.getElementById("starsBg");
  const btn = document.getElementById("starSpeedBtn");
  if (stars) stars.style.animationDuration = starFast ? "10s, 2s" : "36s, 4s";
  if (btn) btn.innerText = starFast ? "🌟 Yıldız Hızı: Hızlı" : "🌟 Yıldız Hızı: Normal";
}

/* ŞİFRE DOĞRULAMA & OTURUM YÖNETİMİ */
function verifySecretCode(rawInput) {
  const clean = (rawInput || "").trim();
  if (clean.length !== _SECRET_CODES.length) return false;
  for (let i = 0; i < _SECRET_CODES.length; i++) {
    if (clean.charCodeAt(i) !== _SECRET_CODES[i]) return false;
  }
  return true;
}

function unlockApplication(fromSavedSession = false) {
  isAppUnlocked = true;
  document.getElementById("loginScreen").classList.add("hidden");
  document.getElementById("content").classList.remove("hidden");
  document.getElementById("catNav").classList.remove("hidden");
  document.getElementById("menuToggleBtn").classList.remove("hidden");

  const chatWidget = document.getElementById("floatingLiveChatWidget");
  if (chatWidget) chatWidget.style.display = "block";

  if (music && !fromSavedSession) {
    music.play().then(syncMusicUI).catch(() => {});
  } else {
    syncMusicUI();
  }

  recordVisitAndWelcome();
  startAllCounters();
  loadMood();
  loadSharedPlaylist();
  if (typeof initDailyWidgets === "function") initDailyWidgets();
  if (typeof startBackgroundFeatures === "function") startBackgroundFeatures();

  if (!fromSavedSession) {
    triggerFireworks(6);
    spawnConfetti(isMobile ? 16 : 28);
  }
}

function checkPassword() {
  const input = document.getElementById("password");
  const card = document.getElementById("loginCard");
  if (!verifySecretCode(input.value)) {
    card.classList.remove("shake");
    void card.offsetWidth;
    card.classList.add("shake");
    input.value = "";
    input.placeholder = "Yanlış şifre sevgilim, tekrar dene ❤️";
    return;
  }

  const remember = document.getElementById("rememberDeviceCheck");
  if (remember && remember.checked) {
    localStorage.setItem("sevgilimSessionUnlocked", "1");
  } else {
    localStorage.removeItem("sevgilimSessionUnlocked");
  }

  unlockApplication(false);
}

function lockSiteSession() {
  localStorage.removeItem("sevgilimSessionUnlocked");
  isAppUnlocked = false;
  const menu = document.getElementById("controlMenuDropdown");
  if (menu) menu.classList.add("hidden-menu");
  document.getElementById("content").classList.add("hidden");
  document.getElementById("catNav").classList.add("hidden");
  document.getElementById("menuToggleBtn").classList.add("hidden");
  document.getElementById("floatingLiveChatWidget").style.display = "none";
  document.getElementById("password").value = "";
  document.getElementById("loginScreen").classList.remove("hidden");
}

function recordVisitAndWelcome() {
  const visitPill = document.getElementById("visitCounterPill");
  let count = Number(localStorage.getItem("sevgilimVisitCount") || 0) + 1;
  localStorage.setItem("sevgilimVisitCount", String(count));
  if (visitPill) visitPill.innerText = `✨ ${count}. giriş`;
}

/* İLİŞKİ & DOĞUM GÜNÜ SAYAÇLARI (AYNI GÜN KUTLAMA DESTEKLİ) */
function startAllCounters() {
  if (countersStarted) return;
  countersStarted = true;
  const startDate = new Date("2026-03-27T17:54:00").getTime();

  function update() {
    const now = Date.now();
    const diff = Math.max(0, now - startDate);

    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);

    document.getElementById("days").innerText = days;
    document.getElementById("hours").innerText = hours;
    document.getElementById("minutes").innerText = minutes;
    const secEl = document.getElementById("seconds");
    if (secEl && secEl.innerText !== String(seconds)) {
      secEl.innerText = seconds;
      secEl.classList.remove("tick-beat");
      void secEl.offsetWidth;
      secEl.classList.add("tick-beat");
    }

    const badge = document.getElementById("milestoneBadge");
    if (badge) {
      badge.innerText = `🏆 Birlikte tam ${days} gün, ${hours} saat oldu!`;
    }

    updateCountdownUnit(9, 10, "mert", "mertBdayCard", "🥳 BUGÜN MERT'İN DOĞUM GÜNÜ! 🎉");
    updateCountdownUnit(7, 3, "ilayda", "ilaydaBdayCard", "🎂 BUGÜN İLAYDA'NIN DOĞUM GÜNÜ! 💖");
    updateCountdownUnit(3, 27, "anniv", "annivCard", "💍 BUGÜN YIL DÖNÜMÜMÜZ! KUTLU OLSUN! ❤️");
    updateCountdownUnit(2, 14, "val", "valCard", "🌹 SEVGİLİLER GÜNÜMÜZ KUTLU OLSUN! 💘");
  }

  update();
  setInterval(update, 1000);
}

function updateCountdownUnit(month, day, prefix, cardId, todayCelebrationText) {
  const now = new Date();
  const cardEl = document.getElementById(cardId);
  const isToday = (now.getMonth() + 1 === month) && (now.getDate() === day);

  if (isToday) {
    if (cardEl) cardEl.classList.add("today-special");
    const dEl = document.getElementById(prefix + "Days");
    const hEl = document.getElementById(prefix + "Hours");
    const mEl = document.getElementById(prefix + "Mins");
    const sEl = document.getElementById(prefix + "Secs");
    if (dEl) dEl.innerText = "🎉";
    if (hEl) hEl.innerText = "❤️";
    if (mEl) mEl.innerText = "✨";
    if (sEl) sEl.innerText = "🥳";
    const subEl = cardEl ? cardEl.querySelector(".bday-sub") : null;
    if (subEl && todayCelebrationText) subEl.innerText = todayCelebrationText;
    return;
  }

  if (cardEl) cardEl.classList.remove("today-special");
  let target = new Date(now.getFullYear(), month - 1, day, 0, 0, 0);
  if (target.getTime() < now.getTime()) {
    target = new Date(now.getFullYear() + 1, month - 1, day, 0, 0, 0);
  }
  const diff = Math.max(0, target.getTime() - now.getTime());
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);

  const dEl = document.getElementById(prefix + "Days");
  if (dEl) dEl.innerText = d;
  const hEl = document.getElementById(prefix + "Hours");
  if (hEl) hEl.innerText = h;
  const mEl = document.getElementById(prefix + "Mins");
  if (mEl) mEl.innerText = m;
  const sEl = document.getElementById(prefix + "Secs");
  if (sEl) sEl.innerText = s;
}

/* GALERİ (DOKUNMATİK SWIPE DAHİL) & LIGHTBOX */
const GALERI_FOTOLAR = [
  { src: "FOTO1.jpg", desc: "📸 Bir Özlemin Başlangıcı ❤️" },
  { src: "FOTO2.jpg", desc: "✨ Gülüşünün En Güzel Hali 💖" },
  { src: "FOTO3.jpg", desc: "🌙 Birlikte Geçen En Özel Anlar 💫" },
  { src: "FOTO4.jpg", desc: "🥰 Kalbimin En Güzel Köşesi ❤️" },
  { src: "FOTO5.jpg", desc: "🌹 Seninle Her Yer Cennet ✨" },
  { src: "FOTO6.jpg", desc: "💍 Sonsuzluğa Giden Yolumuz ❤️‍🩹" }
];
let galeriIdx = 0;
let autoSlideTimer = null;

function renderGaleriFoto() {
  const img = document.getElementById("galeriFoto");
  const noEl = document.getElementById("fotoNo");
  const descEl = document.getElementById("fotoAciklama");
  if (!img) return;
  img.classList.add("fading");
  setTimeout(() => {
    const item = GALERI_FOTOLAR[galeriIdx];
    img.src = item.src;
    if (noEl) noEl.innerText = `${galeriIdx + 1} / ${GALERI_FOTOLAR.length}`;
    if (descEl) descEl.innerText = item.desc;
    img.classList.remove("fading");
  }, 160);
}

function sonrakiFoto() {
  galeriIdx = (galeriIdx + 1) % GALERI_FOTOLAR.length;
  renderGaleriFoto();
}

function oncekiFoto() {
  galeriIdx = (galeriIdx - 1 + GALERI_FOTOLAR.length) % GALERI_FOTOLAR.length;
  renderGaleriFoto();
}

(function initGallerySwipe() {
  const box = document.getElementById("galleryBox");
  if (!box) return;
  let touchStartX = 0;
  box.addEventListener("touchstart", (e) => {
    if (e.touches && e.touches.length === 1) {
      touchStartX = e.touches[0].clientX;
    }
  }, { passive: true });

  box.addEventListener("touchend", (e) => {
    if (!e.changedTouches || e.changedTouches.length === 0) return;
    const diffX = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(diffX) > 42) {
      if (diffX < 0) sonrakiFoto();
      else oncekiFoto();
    }
  }, { passive: true });
})();

function toggleAutoSlide() {
  const btn = document.getElementById("autoSlideBtn");
  if (autoSlideTimer) {
    clearInterval(autoSlideTimer);
    autoSlideTimer = null;
    if (btn) {
      btn.innerText = "▶️ Otomatik Slayt";
      btn.classList.remove("active-slide");
    }
  } else {
    autoSlideTimer = setInterval(sonrakiFoto, 3000);
    if (btn) {
      btn.innerText = "⏸️ Slaytı Durdur";
      btn.classList.add("active-slide");
    }
  }
}

function openLightbox() {
  const item = GALERI_FOTOLAR[galeriIdx];
  openImageLightboxDirect(item.src, item.desc);
}

function openImageLightboxDirect(src, caption) {
  const lb = document.getElementById("lightbox");
  document.getElementById("lightboxImg").src = src;
  document.getElementById("lightboxCaption").innerText = caption || "";
  lb.classList.remove("hidden");
}

function closeLightbox(e) {
  if (!e || e.target.id === "lightbox" || e.target.classList.contains("lightbox-close")) {
    document.getElementById("lightbox").classList.add("hidden");
  }
}

/* ZARF, DİLEK & SÜRPRİZ */
function toggleRealEnvelope() {
  const env = document.getElementById("realEnvelope");
  const hint = document.getElementById("envHint");
  const isOpen = env.classList.toggle("open");
  hint.innerText = isOpen
    ? "💌 Kapatmak için tekrar zarfa dokunabilirsin"
    : "👇 Sana özel mühürlü bir zarf var, açmak için tıkla!";
  if (isOpen) {
    const rect = env.getBoundingClientRect();
    spawnBurst(rect.left + rect.width / 2, rect.top + 40);
    spawnConfetti(isMobile ? 12 : 22);
  }
}

const DILEKLER = [
  "⭐ Dileğin yıldızlara ulaştı: Birlikte kurduğumuz her hayal tek tek gerçek olacak! ❤️",
  "✨ Evren bu dileği duydu: El ele aşamayacağımız hiçbir engel yok sevgilim! 💍",
  "💫 Yıldızlar fısıldıyor: En güzel günlerimiz henüz yaşamadıklarımız... 🥰"
];
function dilek() {
  const el = document.getElementById("dilekSonuc");
  el.innerText = DILEKLER[Math.floor(Math.random() * DILEKLER.length)];
  spawnShootingStar();
  spawnBurst(window.innerWidth / 2, window.innerHeight * 0.65);
}

function surprizAc() {
  const el = document.getElementById("gizliMesaj");
  el.style.display = "block";
  spawnBurst(window.innerWidth / 2, window.innerHeight * 0.75);
  spawnConfetti(isMobile ? 16 : 30);
}

/* ==========================================
   GELİŞMİŞ KALICI MÜZİK OYNATICI (FIREBASE PARÇALI BULUT + INDEXEDDB ÖNBELLEK)
   ========================================== */
const DEFAULT_SONG = {
  id: "default_eriyorum",
  title: "Rafat Hasanlı - Eriyorum",
  src: "Rafat Hasanlı - Eriyorum (320 kbps).mp3",
  isDefault: true
};

let songList = [DEFAULT_SONG];
let currentSongIdx = 0;
let musicSingleLoop = true;
const activeBlobUrls = {};

/* Yerel IndexedDB Önbelleği (Sayfa yenilense bile cihazda kalıcı tutar) */
function openMusicDB() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) return reject(new Error("IndexedDB yok"));
    const req = indexedDB.open("SevgilimMusicCacheDB", 1);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains("songs")) {
        db.createObjectStore("songs");
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveSongBlobToIDB(songId, blob) {
  try {
    const db = await openMusicDB();
    return new Promise((resolve) => {
      const tx = db.transaction("songs", "readwrite");
      tx.objectStore("songs").put(blob, songId);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  } catch (_e) {
    return false;
  }
}

async function getSongBlobFromIDB(songId) {
  try {
    const db = await openMusicDB();
    return new Promise((resolve) => {
      const tx = db.transaction("songs", "readonly");
      const req = tx.objectStore("songs").get(songId);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch (_e) {
    return null;
  }
}

async function deleteSongBlobFromIDB(songId) {
  try {
    const db = await openMusicDB();
    const tx = db.transaction("songs", "readwrite");
    tx.objectStore("songs").delete(songId);
  } catch (_e) {}
}

function getLocalSavedSongMetas() {
  try {
    return JSON.parse(localStorage.getItem("sevgilimLocalSavedSongs") || "[]");
  } catch (_e) {
    return [];
  }
}

function saveLocalSongMeta(meta) {
  const list = getLocalSavedSongMetas().filter(s => s.id !== meta.id);
  list.push(meta);
  localStorage.setItem("sevgilimLocalSavedSongs", JSON.stringify(list));
}

function removeLocalSongMeta(songId) {
  const list = getLocalSavedSongMetas().filter(s => s.id !== songId);
  localStorage.setItem("sevgilimLocalSavedSongs", JSON.stringify(list));
}

function readFileAsArrayBuffer(file) {
  if (file.arrayBuffer) {
    return file.arrayBuffer();
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error || new Error("Dosya okunamadı"));
    reader.readAsArrayBuffer(file);
  });
}

function uint8ToBase64(u8) {
  let binary = "";
  const step = 0x2000;
  for (let i = 0; i < u8.length; i += step) {
    binary += String.fromCharCode.apply(null, u8.subarray(i, i + step));
  }
  return btoa(binary);
}

function base64ToUint8(b64) {
  const binary = atob(b64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function triggerMusicFilePicker() {
  const input = document.getElementById("newMp3FileInput");
  if (!input) return;
  input.value = "";
  input.click();
}

function syncMusicUI() {
  const mBtn = document.getElementById("menuMusicBtn");
  const pBtn = document.getElementById("playerPlayPauseBtn");
  const titleEl = document.getElementById("playerSongTitle");
  const activeSong = songList[currentSongIdx] || DEFAULT_SONG;

  if (titleEl) titleEl.innerText = activeSong.title;
  if (musicTag) musicTag.innerText = `🎵 ${activeSong.title}`;

  if (!music.paused) {
    if (mBtn) mBtn.innerHTML = "🔊 Müziği Durdur";
    if (pBtn) pBtn.innerText = "⏸️ Durdur";
    if (musicTag) musicTag.classList.remove("hidden");
  } else {
    if (mBtn) mBtn.innerHTML = "🎵 Müziği Başlat";
    if (pBtn) pBtn.innerText = "▶️ Başlat";
    if (musicTag) musicTag.classList.add("hidden");
  }
}

function toggleMusic() {
  if (music.paused) {
    music.play().then(syncMusicUI).catch(() => {});
  } else {
    music.pause();
    syncMusicUI();
  }
}

function toggleMusicLoopMode() {
  musicSingleLoop = !musicSingleLoop;
  const btn = document.getElementById("musicLoopModeBtn");
  if (btn) {
    btn.innerText = musicSingleLoop ? "🔂 Tek Şarkı Tekrarı" : "🔁 Liste Döngüsü";
  }
}

function seekMusicTrack(pctVal) {
  if (music && isFinite(music.duration) && music.duration > 0) {
    music.currentTime = (Number(pctVal) / 100) * music.duration;
  }
}

function changeMusicVolume(volVal) {
  if (!music) return;
  const v = Math.max(0, Math.min(100, Number(volVal)));
  music.volume = v / 100;
  const lbl = document.getElementById("musicVolumeValEl");
  if (lbl) lbl.innerText = `%${v}`;
}

if (music) {
  music.addEventListener("timeupdate", () => {
    const slider = document.getElementById("musicSeekSlider");
    const curEl = document.getElementById("musicCurrentTimeEl");
    const durEl = document.getElementById("musicDurationEl");
    if (curEl) curEl.innerText = formatAudioTime(music.currentTime);
    if (durEl) durEl.innerText = formatAudioTime(music.duration);
    if (slider && isFinite(music.duration) && music.duration > 0) {
      slider.value = String(Math.round((music.currentTime / music.duration) * 100));
    }
  });

  music.addEventListener("loadedmetadata", () => {
    const durEl = document.getElementById("musicDurationEl");
    if (durEl) durEl.innerText = formatAudioTime(music.duration);
  });

  music.addEventListener("ended", () => {
    if (musicSingleLoop || songList.length <= 1) {
      music.currentTime = 0;
      music.play().then(syncMusicUI).catch(() => {});
    } else {
      playNextSong();
    }
  });
}

async function openMusicPlayerModal() {
  document.getElementById("musicPlayerModalBackdrop").classList.remove("hidden");
  const menu = document.getElementById("controlMenuDropdown");
  if (menu) menu.classList.add("hidden-menu");
  await loadSharedPlaylist();
}

function closeMusicPlayerModal() {
  document.getElementById("musicPlayerModalBackdrop").classList.add("hidden");
}

async function resolveSongPlayableUrl(song) {
  if (song.isDefault) return song.src;
  if (activeBlobUrls[song.id]) return activeBlobUrls[song.id];

  // 1. Önce telefonun yerel kalıcı önbelleğine (IndexedDB) bak
  const cachedBlob = await getSongBlobFromIDB(song.id);
  if (cachedBlob) {
    activeBlobUrls[song.id] = URL.createObjectURL(cachedBlob);
    return activeBlobUrls[song.id];
  }

  // 2. Bu cihazda yoksa buluttaki parçalardan indir ve önbelleğe al
  const statusEl = document.getElementById("musicUploadStatus");
  const totalChunks = Number(song.chunkCount || 1);
  const basePath = song.storageBase || "shared_playlist_chunks";
  const byteArrays = [];

  for (let i = 0; i < totalChunks; i++) {
    if (statusEl) {
      const pct = Math.round(((i + 1) / totalChunks) * 100);
      statusEl.innerText = `⏳ "${song.title}" hazırlanıyor (%${pct})...`;
    }
    const res = await fetch(`${FIREBASE_DB_URL}/${basePath}/${encodeURIComponent(song.id)}/${i}.json`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const b64Chunk = await res.json();
    if (!b64Chunk) throw new Error("Ses parçası bulunamadı");
    byteArrays.push(base64ToUint8(b64Chunk));
  }

  const fullBlob = new Blob(byteArrays, { type: song.mimeType || "audio/mpeg" });
  await saveSongBlobToIDB(song.id, fullBlob);
  activeBlobUrls[song.id] = URL.createObjectURL(fullBlob);
  if (statusEl) statusEl.innerText = "";
  return activeBlobUrls[song.id];
}

async function playSongAt(idx) {
  currentSongIdx = (idx + songList.length) % songList.length;
  const song = songList[currentSongIdx];
  initPlaylistUI();

  try {
    const playableUrl = await resolveSongPlayableUrl(song);
    music.src = playableUrl;
    music.load();
    await music.play();
    syncMusicUI();
  } catch (err) {
    const statusEl = document.getElementById("musicUploadStatus");
    if (statusEl) statusEl.innerText = `❌ Şarkı çalınamadı: ${err && err.message ? err.message : "Bağlantı hatası"}`;
  }
}

function playNextSong() { playSongAt(currentSongIdx + 1); }
function playPrevSong() { playSongAt(currentSongIdx - 1); }

async function putChunkWithRetry(url, b64, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(b64)
      });
      if (res.ok) return { ok: true, status: res.status };
      if (res.status === 401 || res.status === 403) return { ok: false, status: res.status };
    } catch (_e) {}
    await new Promise(r => setTimeout(r, 400 * attempt));
  }
  return { ok: false, status: 0 };
}

async function handleNewMusicUpload(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;

  const statusEl = document.getElementById("musicUploadStatus");
  const progWrap = document.getElementById("musicUploadProgressWrap");
  const progBar = document.getElementById("musicUploadProgressBar");

  const songId = "song_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7);
  const cleanName = file.name.replace(/\.[^/.]+$/, "") || "Yeni Şarkı";
  const mimeType = file.type || "audio/mpeg";
  const sizeMB = (file.size / (1024 * 1024)).toFixed(1);

  if (progWrap) progWrap.classList.remove("hidden");
  if (progBar) progBar.style.width = "5%";
  if (statusEl) statusEl.innerText = `⏳ "${cleanName}" (${sizeMB} MB) hazırlanıyor...`;

  try {
    // 1. Önce cihazın kalıcı IndexedDB hafızasına kesin olarak kaydet
    await saveSongBlobToIDB(songId, file);
    activeBlobUrls[songId] = URL.createObjectURL(file);

    const buffer = await readFileAsArrayBuffer(file);
    const fullBytes = new Uint8Array(buffer);
    const CHUNK_BYTES = 262144; // 256 KB (Mobil 4G/Wi-Fi için en kararlı boyut)
    const totalChunks = Math.max(1, Math.ceil(fullBytes.length / CHUNK_BYTES));

    let metaBase = "shared_playlist";
    let chunkBase = "shared_playlist_chunks";
    let cloudSaved = true;

    for (let i = 0; i < totalChunks; i++) {
      const slice = fullBytes.subarray(i * CHUNK_BYTES, Math.min(fullBytes.length, (i + 1) * CHUNK_BYTES));
      const b64 = uint8ToBase64(slice);

      let uploadRes = await putChunkWithRetry(`${FIREBASE_DB_URL}/${chunkBase}/${encodeURIComponent(songId)}/${i}.json`, b64);

      // Eğer özel kurallar nedeniyle izin reddedilirse yetkili düğüme geç
      if (!uploadRes.ok && (uploadRes.status === 401 || uploadRes.status === 403) && i === 0) {
        metaBase = "shared_voice_notes/_playlist_meta";
        chunkBase = "shared_voice_notes/_playlist_chunks";
        uploadRes = await putChunkWithRetry(`${FIREBASE_DB_URL}/${chunkBase}/${encodeURIComponent(songId)}/${i}.json`, b64);
      }

      if (!uploadRes.ok) {
        cloudSaved = false;
        break;
      }

      const pct = Math.round(((i + 1) / totalChunks) * 100);
      if (progBar) progBar.style.width = `${pct}%`;
      if (statusEl) statusEl.innerText = `📤 Buluta yükleniyor: %${pct} (${i + 1}/${totalChunks})`;
    }

    const songMeta = {
      id: songId,
      title: cleanName,
      mimeType,
      chunkCount: totalChunks,
      sizeMB,
      storageBase: chunkBase,
      ts: Date.now()
    };

    if (cloudSaved) {
      const metaRes = await fetch(`${FIREBASE_DB_URL}/${metaBase}/${encodeURIComponent(songId)}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(songMeta)
      });
      if (!metaRes.ok) cloudSaved = false;
    }

    saveLocalSongMeta(songMeta);

    if (progBar) progBar.style.width = "100%";
    if (statusEl) {
      statusEl.innerText = cloudSaved
        ? `✅ "${cleanName}" kalıcı olarak eklendi! İki telefondan da dinlenebilir ❤️`
        : `✅ "${cleanName}" bu cihaza kalıcı kaydedildi! ❤️`;
    }
    setTimeout(() => {
      if (progWrap) progWrap.classList.add("hidden");
    }, 1500);

    await loadSharedPlaylist();
    if (songList.length > 1 && musicSingleLoop) {
      toggleMusicLoopMode();
    }
    const newIdx = songList.findIndex(s => s.id === songId);
    if (newIdx >= 0) {
      playSongAt(newIdx);
    }
  } catch (err) {
    if (progWrap) progWrap.classList.add("hidden");
    if (statusEl) {
      statusEl.innerText = `❌ Hata: ${err && err.message ? err.message : "Dosya okunamadı"}`;
    }
  }
}

async function deleteSharedSong(songId, event) {
  if (event) event.stopPropagation();
  const activeSong = songList[currentSongIdx];
  removeLocalSongMeta(songId);
  await deleteSongBlobFromIDB(songId);

  if (activeBlobUrls[songId]) {
    URL.revokeObjectURL(activeBlobUrls[songId]);
    delete activeBlobUrls[songId];
  }

  try {
    await Promise.all([
      fetch(`${FIREBASE_DB_URL}/shared_playlist/${encodeURIComponent(songId)}.json`, { method: "DELETE" }),
      fetch(`${FIREBASE_DB_URL}/shared_playlist_chunks/${encodeURIComponent(songId)}.json`, { method: "DELETE" }),
      fetch(`${FIREBASE_DB_URL}/shared_voice_notes/_playlist_meta/${encodeURIComponent(songId)}.json`, { method: "DELETE" }),
      fetch(`${FIREBASE_DB_URL}/shared_voice_notes/_playlist_chunks/${encodeURIComponent(songId)}.json`, { method: "DELETE" })
    ]);
  } catch (_e) {}

  if (activeSong && activeSong.id === songId) {
    music.pause();
    currentSongIdx = 0;
    music.src = DEFAULT_SONG.src;
    syncMusicUI();
  }
  await loadSharedPlaylist();
}

async function loadSharedPlaylist() {
  const activeId = (songList[currentSongIdx] && songList[currentSongIdx].id) || DEFAULT_SONG.id;
  const mergedMap = new Map();

  // Yerel kalıcı kayıtları yükle
  getLocalSavedSongMetas().forEach(item => {
    if (item && item.id) mergedMap.set(item.id, { ...item, isDefault: false });
  });

  // Buluttaki ortak listeyi çek ve birleştir
  try {
    const [res1, res2] = await Promise.all([
      fetch(`${FIREBASE_DB_URL}/shared_playlist.json`).catch(() => null),
      fetch(`${FIREBASE_DB_URL}/shared_voice_notes/_playlist_meta.json`).catch(() => null)
    ]);

    for (const r of [res1, res2]) {
      if (r && r.ok) {
        const data = await r.json();
        if (data && typeof data === "object") {
          Object.entries(data).forEach(([id, item]) => {
            if (item && typeof item === "object") {
              mergedMap.set(id, { id, ...item, isDefault: false });
            }
          });
        }
      }
    }
  } catch (_e) {}

  const cloudSongs = Array.from(mergedMap.values()).sort((a, b) => (a.ts || 0) - (b.ts || 0));
  songList = [DEFAULT_SONG, ...cloudSongs];

  const foundIdx = songList.findIndex(s => s.id === activeId);
  currentSongIdx = foundIdx >= 0 ? foundIdx : 0;
  initPlaylistUI();
}

function initPlaylistUI() {
  const container = document.getElementById("playlistContainer");
  if (!container) return;
  container.innerHTML = "";
  songList.forEach((song, idx) => {
    const row = document.createElement("div");
    row.style.display = "flex";
    row.style.alignItems = "center";
    row.style.gap = "6px";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "menu-item-btn";
    btn.style.flex = "1";
    btn.style.justifyContent = "space-between";
    btn.style.borderColor = idx === currentSongIdx ? "var(--accent-gold)" : "rgba(255,255,255,0.08)";

    const sizeTag = song.sizeMB ? ` <small style="opacity:0.65;">(${song.sizeMB} MB)</small>` : "";
    btn.innerHTML = `<span>${idx === currentSongIdx ? "🎶" : "🎵"} ${escapeNoteHtml(song.title)}</span>${sizeTag}`;
    btn.onclick = () => playSongAt(idx);
    row.appendChild(btn);

    if (!song.isDefault) {
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "note-del-btn";
      delBtn.innerText = "Sil";
      delBtn.onclick = (e) => deleteSharedSong(song.id, e);
      row.appendChild(delBtn);
    }

    container.appendChild(row);
  });
  syncMusicUI();
}

/* ==========================================
   FIREBASE ÖZELLİKLERİ
   ========================================== */

/* 1. RUH HALİ */
function setMood(moodText) {
  document.getElementById("customMoodInput").value = moodText;
}

async function saveMood() {
  const input = document.getElementById("customMoodInput");
  const disp = document.getElementById("currentMoodDisplay");
  const mood = (input.value || "").trim();
  if (!mood) return;
  disp.innerText = `✨ Güncel Ruh Hali: ${mood}`;
  try {
    await fetch(`${FIREBASE_DB_URL}/guncel_ruh_hali.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mood, updatedAt: Date.now() })
    });
  } catch (_e) {}
  spawnBurst(window.innerWidth / 2, window.innerHeight * 0.85);
}

async function loadMood() {
  try {
    const res = await fetch(`${FIREBASE_DB_URL}/guncel_ruh_hali.json`);
    const data = await res.json();
    if (data && data.mood) {
      document.getElementById("currentMoodDisplay").innerText = `✨ Güncel Ruh Hali: ${data.mood}`;
    }
  } catch (_e) {}
}

/* 2. DİZİ & FİLM TAKİBİ + PUANLAMA */
function openMovieModal() {
  document.getElementById("movieModalBackdrop").classList.remove("hidden");
  const drop = document.getElementById("controlMenuDropdown");
  if (drop) drop.classList.add("hidden-menu");
  loadMovieList();
}

function closeMovieModal() {
  document.getElementById("movieModalBackdrop").classList.add("hidden");
}

function movieListUrl() { return `${FIREBASE_DB_URL}/dizi_film_listesi.json`; }
function singleMovieUrl(id) { return `${FIREBASE_DB_URL}/dizi_film_listesi/${encodeURIComponent(id)}.json`; }

async function addMovieItem() {
  const input = document.getElementById("movieNameInput");
  const name = (input.value || "").trim();
  if (!name) return;
  try {
    await fetch(movieListUrl(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, watched: false, mertScore: 0, ilaydaScore: 0, ts: Date.now() })
    });
    input.value = "";
    await loadMovieList();
  } catch (_e) {}
}

async function toggleMovieWatched(id, currentWatched) {
  await fetch(singleMovieUrl(id), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ watched: !currentWatched })
  });
  await loadMovieList();
}

async function rateMovieItem(id, who, score) {
  const field = who === "mert" ? "mertScore" : "ilaydaScore";
  await fetch(singleMovieUrl(id), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ [field]: Number(score) })
  });
  await loadMovieList();
}

async function deleteMovieItem(id) {
  await fetch(singleMovieUrl(id), { method: "DELETE" });
  await loadMovieList();
}

async function loadMovieList() {
  const container = document.getElementById("movieListContainer");
  if (!container) return;
  try {
    const res = await fetch(movieListUrl());
    const data = await res.json();
    if (!data) {
      container.innerHTML = "<p style='font-size:13.5px;opacity:0.75;text-align:center;'>Henüz dizi veya film eklenmemiş. 🎬</p>";
      return;
    }

    const list = Object.entries(data).map(([id, item]) => ({ id, ...item })).sort((a, b) => (b.ts || 0) - (a.ts || 0));
    container.innerHTML = "";
    list.forEach((item) => {
      const card = document.createElement("div");
      card.style.padding = "12px 14px";
      card.style.background = "rgba(255,255,255,0.06)";
      card.style.border = "1px solid rgba(255,255,255,0.12)";
      card.style.borderRadius = "14px";

      const mScore = Number(item.mertScore || 0);
      const iScore = Number(item.ilaydaScore || 0);

      card.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <span style="font-size:14.5px;font-weight:700;color:${item.watched ? "#80ed99" : "#fff"};">
            ${escapeNoteHtml(item.name)} (${item.watched ? "✅ İzlendi" : "⏳ İzlenecek"})
          </span>
          <div style="display:flex;gap:6px;">
            <button type="button" class="note-del-btn" onclick="toggleMovieWatched('${item.id}', ${Boolean(item.watched)})">
              ${item.watched ? "Geri Al" : "İzlendi"}
            </button>
            <button type="button" class="note-del-btn" onclick="deleteMovieItem('${item.id}')">Sil</button>
          </div>
        </div>
        <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:8px;font-size:12.5px;color:var(--text-muted);">
          <span>💙 Mert Puanı: 
            <select style="width:auto;padding:2px 6px;margin:0;font-size:12px;" onchange="rateMovieItem('${item.id}', 'mert', this.value)">
              ${[0,1,2,3,4,5,6,7,8,9,10].map(n => `<option value="${n}" ${mScore === n ? "selected" : ""}>${n === 0 ? "-" : n + "/10"}</option>`).join("")}
            </select>
          </span>
          <span>💖 İlayda Puanı: 
            <select style="width:auto;padding:2px 6px;margin:0;font-size:12px;" onchange="rateMovieItem('${item.id}', 'ilayda', this.value)">
              ${[0,1,2,3,4,5,6,7,8,9,10].map(n => `<option value="${n}" ${iScore === n ? "selected" : ""}>${n === 0 ? "-" : n + "/10"}</option>`).join("")}
            </select>
          </span>
        </div>
      `;
      container.appendChild(card);
    });
  } catch (_e) {}
}

/* 3. ORTAK NOT PANOSU */
let selectedNoteAuthor = "Mert";
let pendingNotePhotoBase64 = "";

function sharedNotesUrl() { return `${FIREBASE_DB_URL}/shared_love_notes.json`; }

function openNotesModal() {
  document.getElementById("notesModalBackdrop").classList.remove("hidden");
  const drop = document.getElementById("controlMenuDropdown");
  if (drop) drop.classList.add("hidden-menu");
  loadSharedNotes();
}

function closeNotesModal() {
  document.getElementById("notesModalBackdrop").classList.add("hidden");
}

function setNoteAuthor(author) {
  selectedNoteAuthor = author;
  document.getElementById("noteAuthorMert").classList.toggle("active-mert", author === "Mert");
  document.getElementById("noteAuthorIlayda").classList.toggle("active-ilayda", author === "İlayda");
}

async function handleNotePhotoSelect(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const statusEl = document.getElementById("sharedNoteStatus");
  statusEl.innerText = "Fotoğraf hazırlanıyor...";
  try {
    pendingNotePhotoBase64 = await compressImageToDataUrl(file, 900, 0.76);
    document.getElementById("notePhotoPreviewImg").src = pendingNotePhotoBase64;
    document.getElementById("notePhotoPreviewWrap").classList.remove("hidden");
    statusEl.innerText = "Fotoğraf eklendi 📷";
  } catch (_e) {
    statusEl.innerText = "Fotoğraf okunamadı.";
  }
}

function clearNotePhotoSelection() {
  pendingNotePhotoBase64 = "";
  document.getElementById("notePhotoFile").value = "";
  document.getElementById("notePhotoPreviewWrap").classList.add("hidden");
}

async function saveSharedNote() {
  const input = document.getElementById("sharedNoteInput");
  const statusEl = document.getElementById("sharedNoteStatus");
  const btn = document.getElementById("saveSharedNoteBtn");
  const text = (input.value || "").trim();
  if (!text && !pendingNotePhotoBase64) return;

  btn.disabled = true;
  statusEl.innerText = "Kaydediliyor...";
  const nowStr = new Date().toLocaleString("tr-TR", {
    day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit"
  });

  try {
    await fetch(sharedNotesUrl(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        author: selectedNoteAuthor,
        text,
        image: pendingNotePhotoBase64 || "",
        date: nowStr,
        ts: Date.now()
      })
    });
    input.value = "";
    clearNotePhotoSelection();
    statusEl.innerText = "Notun kaydedildi! 💌";
    await loadSharedNotes();
  } catch (_e) {
    statusEl.innerText = "Bağlantı hatası.";
  } finally {
    btn.disabled = false;
  }
}

async function deleteSharedNote(id) {
  await fetch(`${FIREBASE_DB_URL}/shared_love_notes/${encodeURIComponent(id)}.json`, { method: "DELETE" });
  await loadSharedNotes();
}

async function loadSharedNotes() {
  const feed = document.getElementById("sharedNotesFeed");
  if (!feed) return;
  try {
    const res = await fetch(sharedNotesUrl());
    const data = await res.json();
    if (!data) {
      feed.innerHTML = "<p style='font-size:13.5px;opacity:0.75;text-align:center;'>Henüz bırakılmış bir not yok. ✨</p>";
      return;
    }
    const list = Object.entries(data).map(([id, item]) => ({ id, ...item })).sort((a, b) => (b.ts || 0) - (a.ts || 0));
    feed.innerHTML = "";
    list.forEach((item) => {
      const isMert = item.author === "Mert";
      const bubble = document.createElement("div");
      bubble.className = `note-bubble ${isMert ? "from-mert" : "from-ilayda"}`;
      bubble.innerHTML = `
        <div class="note-meta">
          <span style="color:${isMert ? "#72efdd" : "#ff9bc8"};">${isMert ? "💙 Mert" : "💖 İlayda"} · <small>${escapeNoteHtml(item.date || "")}</small></span>
          <button type="button" class="note-del-btn" onclick="deleteSharedNote('${item.id}')">Sil</button>
        </div>
        ${item.text ? `<div style="font-size:14.5px;color:#fff;">${escapeNoteHtml(item.text)}</div>` : ""}
      `;
      if (item.image) {
        const imgEl = document.createElement("img");
        imgEl.src = item.image;
        imgEl.className = "note-attached-img";
        imgEl.onclick = () => openImageLightboxDirect(item.image, `${item.author} (${item.date || ""})`);
        bubble.appendChild(imgEl);
      }
      feed.appendChild(bubble);
    });
  } catch (_e) {}
}

/* 4. ORTAK BULUT GALERİ */
function cloudGalleryUrl() { return `${FIREBASE_DB_URL}/shared_cloud_gallery.json`; }

function openCloudGalleryModal() {
  document.getElementById("cloudGalleryBackdrop").classList.remove("hidden");
  const drop = document.getElementById("controlMenuDropdown");
  if (drop) drop.classList.add("hidden-menu");
  loadCloudGallery();
}

function closeCloudGalleryModal() {
  document.getElementById("cloudGalleryBackdrop").classList.add("hidden");
}

async function handleCloudGalleryUpload(e) {
  const files = Array.from(e.target.files || []);
  if (files.length === 0) return;

  const statusEl = document.getElementById("cloudGalleryStatus");
  const capInput = document.getElementById("cloudPhotoCaptionInput");
  const baseCaption = (capInput.value || "").trim();
  const nowStr = new Date().toLocaleDateString("tr-TR");
  statusEl.innerText = `${files.length} fotoğraf yükleniyor...`;

  try {
    for (let i = 0; i < files.length; i++) {
      const dataUrl = await compressImageToDataUrl(files[i], 1024, 0.8);
      await fetch(cloudGalleryUrl(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image: dataUrl,
          caption: baseCaption || `Anımız · ${nowStr}`,
          date: nowStr,
          ts: Date.now() + i
        })
      });
    }
    capInput.value = "";
    e.target.value = "";
    statusEl.innerText = "Fotoğraflar kaydedildi! ❤️";
    await loadCloudGallery();
  } catch (_e) {
    statusEl.innerText = "Yükleme hatası.";
  }
}

async function deleteCloudPhoto(id) {
  await fetch(`${FIREBASE_DB_URL}/shared_cloud_gallery/${encodeURIComponent(id)}.json`, { method: "DELETE" });
  await loadCloudGallery();
}

async function loadCloudGallery() {
  const grid = document.getElementById("cloudGalleryGrid");
  if (!grid) return;
  try {
    const res = await fetch(cloudGalleryUrl());
    const data = await res.json();
    if (!data) {
      grid.innerHTML = "<p style='font-size:13.5px;opacity:0.75;grid-column:1/-1;text-align:center;'>Henüz fotoğraf eklenmemiş. 📸</p>";
      return;
    }
    const list = Object.entries(data).map(([id, item]) => ({ id, ...item })).sort((a, b) => (b.ts || 0) - (a.ts || 0));
    grid.innerHTML = "";
    list.forEach((item) => {
      const card = document.createElement("div");
      card.className = "cloud-photo-card";

      const img = document.createElement("img");
      img.src = item.image;
      img.onclick = () => openImageLightboxDirect(item.image, item.caption || "");

      const footer = document.createElement("div");
      footer.style.display = "flex";
      footer.style.justifyContent = "space-between";
      footer.style.alignItems = "center";
      footer.style.marginTop = "6px";

      const cap = document.createElement("span");
      cap.className = "cloud-photo-caption";
      cap.innerText = item.caption || item.date || "";

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "note-del-btn";
      delBtn.innerText = "Sil";
      delBtn.onclick = () => deleteCloudPhoto(item.id);

      footer.appendChild(cap);
      footer.appendChild(delBtn);
      card.appendChild(img);
      card.appendChild(footer);
      grid.appendChild(card);
    });
  } catch (_e) {}
}

/* 5. CANLI SOHBET ODASI (OKUNMAMIŞ BİLDİRİM ROZETİ + ODA HATIRLAMA + AKILLI GÜNCELLEME) */
let activeLiveChatRoom = "";
let liveChatPollTimer = null;
let selectedChatAuthor = localStorage.getItem("sevgilimChatAuthor") || "Mert";
let lastRenderedChatSignature = "";

function setChatAuthor(author) {
  selectedChatAuthor = author;
  localStorage.setItem("sevgilimChatAuthor", author);
  document.getElementById("chatAuthorMert").classList.toggle("active-mert", author === "Mert");
  document.getElementById("chatAuthorIlayda").classList.toggle("active-ilayda", author === "İlayda");
}

function updateUnreadChatBadge(count) {
  const badge = document.getElementById("chatUnreadBadge");
  if (!badge) return;
  if (count > 0) {
    badge.innerText = count > 9 ? "9+" : String(count);
    badge.classList.remove("hidden");
  } else {
    badge.classList.add("hidden");
  }
}

function openLiveChatModal() {
  document.getElementById("liveChatModalBackdrop").classList.remove("hidden");
  const menu = document.getElementById("controlMenuDropdown");
  if (menu) menu.classList.add("hidden-menu");
  setChatAuthor(selectedChatAuthor);
  updateUnreadChatBadge(0);
  if (activeLiveChatRoom) {
    pollLiveChatData(true);
  }
}

function closeLiveChatModal() {
  document.getElementById("liveChatModalBackdrop").classList.add("hidden");
}

function liveChatUrl(code) {
  return `${FIREBASE_DB_URL}/live_chat_rooms_v1/${encodeURIComponent(code)}.json`;
}

async function joinLiveChatRoom(forcedCode = "", silentBackground = false) {
  const inputEl = document.getElementById("liveChatRoomInput");
  const raw = forcedCode || (inputEl ? inputEl.value : "");
  const code = (raw || "").trim().replace(/[^a-zA-Z0-9_-]/g, "");
  if (code.length < 4) {
    if (!silentBackground) {
      document.getElementById("liveChatStatusText").innerText = "Oda kodu en az 4 karakter olmalıdır (örn: 2703).";
    }
    return;
  }

  activeLiveChatRoom = code;
  localStorage.setItem("sevgilimLastChatRoom", code);
  if (inputEl && !inputEl.value) inputEl.value = code;

  if (!silentBackground) {
    document.getElementById("liveChatStatusText").innerText = "Odaya bağlanılıyor...";
  }

  try {
    const res = await fetch(liveChatUrl(code));
    let data = await res.json();
    if (!data) {
      data = {
        messages: [{ id: "m1", author: "Mert", text: "Canlı sohbet odasına hoş geldin sevgilim ❤️", time: "17:54" }],
        updatedAt: Date.now()
      };
      await fetch(liveChatUrl(code), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
    }
    document.getElementById("liveChatStatusText").innerText = `Oda: ${code} · Bağlandı 💬`;
    if (liveChatPollTimer) clearInterval(liveChatPollTimer);
    liveChatPollTimer = setInterval(() => pollLiveChatData(false), 2000);
    pollLiveChatData(!silentBackground);
  } catch (_e) {
    if (!silentBackground) {
      document.getElementById("liveChatStatusText").innerText = "Bağlantı hatası.";
    }
  }
}

async function sendLiveChatMessage() {
  const input = document.getElementById("liveChatMsgInput");
  const text = (input.value || "").trim();
  if (!text || !activeLiveChatRoom) return;
  input.value = "";

  const timeStr = new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
  const newMsg = {
    id: "msg_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6),
    author: selectedChatAuthor,
    text,
    time: timeStr
  };

  try {
    const res = await fetch(liveChatUrl(activeLiveChatRoom));
    const data = (await res.json()) || { messages: [] };
    const messages = data.messages || [];
    messages.push(newMsg);
    if (messages.length > 60) messages.shift();

    await fetch(liveChatUrl(activeLiveChatRoom), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages, updatedAt: Date.now() })
    });
    pollLiveChatData(true);
  } catch (_e) {}
}

async function pollLiveChatData(forceMarkRead = false) {
  if (!activeLiveChatRoom || !isAppUnlocked) return;
  try {
    const res = await fetch(liveChatUrl(activeLiveChatRoom));
    const data = await res.json();
    if (!data) return;

    const messages = data.messages || [];
    const lastMsg = messages.length ? messages[messages.length - 1] : null;
    const seenKey = `sevgilimChatSeen_${activeLiveChatRoom}`;
    const isModalOpen = !document.getElementById("liveChatModalBackdrop").classList.contains("hidden");

    if (isModalOpen || forceMarkRead) {
      if (lastMsg && lastMsg.id) {
        localStorage.setItem(seenKey, lastMsg.id);
      }
      updateUnreadChatBadge(0);
    } else if (lastMsg && lastMsg.id) {
      const lastSeenId = localStorage.getItem(seenKey) || "";
      if (!lastSeenId) {
        localStorage.setItem(seenKey, lastMsg.id);
      } else if (lastSeenId !== lastMsg.id) {
        const seenIdx = messages.findIndex(m => m.id === lastSeenId);
        const unreadCount = seenIdx >= 0 ? (messages.length - 1 - seenIdx) : 1;
        updateUnreadChatBadge(unreadCount);
      }
    }

    const sig = `${messages.length}_${lastMsg ? lastMsg.id : "empty"}`;
    if (sig === lastRenderedChatSignature) return;
    lastRenderedChatSignature = sig;

    const feed = document.getElementById("liveChatFeed");
    feed.innerHTML = "";
    messages.forEach((msg) => {
      const isMert = msg.author === "Mert";
      const bubble = document.createElement("div");
      bubble.style.padding = "7px 11px";
      bubble.style.borderRadius = "10px";
      bubble.style.background = isMert ? "rgba(76, 201, 240, 0.14)" : "rgba(255, 95, 157, 0.16)";
      bubble.style.fontSize = "13px";
      bubble.innerHTML = `<span style="font-weight:700;color:${isMert ? "#72efdd" : "#ff9bc8"};">${isMert ? "💙 Mert" : "💖 İlayda"}</span> <span style="opacity:0.6;font-size:11px;">(${escapeNoteHtml(msg.time || "")})</span><br>${escapeNoteHtml(msg.text)}`;
      feed.appendChild(bubble);
    });
    feed.scrollTop = feed.scrollHeight;
  } catch (_e) {}
}

/* SCROLL İLERLEME ÇUBUĞU, BÖLÜM ANİMASYONU & YUKARI ÇIK BUTONU */
window.addEventListener("scroll", () => {
  const scrollTop = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
  const bar = document.getElementById("progressBar");
  if (bar) bar.style.width = pct + "%";

  const topBtn = document.getElementById("scrollTopBtn");
  if (topBtn) topBtn.classList.toggle("show", scrollTop > 350);

  document.querySelectorAll(".section").forEach((sec) => {
    const rect = sec.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.85) sec.classList.add("visible");
  });
});