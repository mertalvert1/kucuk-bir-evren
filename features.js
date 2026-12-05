/* ==========================================
   3. EK ÖZELLİKLER (KAVANOZ, ZAMAN KAPSÜLÜ, HARİTA, ÇARK, SES, TAKVİM, HAYALLER)
   ========================================== */

/* ÜST MENÜ SCROLLSPY (AKTİF KATEGORİ VURGUSU) */
(function initNavScrollSpy() {
  const nav = document.getElementById("catNav");
  if (!nav) return;
  const links = Array.from(nav.querySelectorAll("a[href^='#']"));
  const sectionIds = links.map(a => a.getAttribute("href").slice(1));

  function updateActiveNav() {
    const scrollPos = window.scrollY + 180;
    let currentId = sectionIds[0];
    for (const id of sectionIds) {
      const el = document.getElementById(id);
      if (el && el.offsetTop <= scrollPos) {
        currentId = id;
      }
    }
    links.forEach(a => {
      const isMatch = a.getAttribute("href") === `#${currentId}`;
      a.classList.toggle("active", isMatch);
      if (isMatch && window.innerWidth <= 768) {
        a.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
      }
    });
  }

  window.addEventListener("scroll", updateActiveNav, { passive: true });
})();

/* GÜNLÜK SEVGİ KARTI, GÜNÜN SÖZÜ & ANI KÖŞESİ */
const LOVE_CARDS_POOL = [
  "💖 Bugün de aklımdan bir saniye bile çıkmadın. İyi ki benimsin!",
  "✨ Gülüşün, en karanlık günümü bile bir anda aydınlatan tek ışık.",
  "🌹 Seninle geçen her dakika, ömrümün en kıymetli hazinesi.",
  "🥰 Dünyayı yeniden gezme şansım olsa, yine ilk senin elini tutardım.",
  "💫 Varlığın bana huzur, sesin ise en güzel melodi gibi geliyor.",
  "❤️ Bugün kendine çok iyi bak sevgilim, çünkü sen benim her şeyimsin.",
  "💍 Geleceğe dair kurduğum her hayalin başrolünde sadece sen varsın.",
  "🦊🐰 Tilki ve tavşan gibi; nerede olursak olalım kalbimiz hep yan yana!"
];

const DAILY_QUOTES_POOL = [
  "“Sen benim en güzel tesadüfüm, en doğru kararımsın.”",
  "“Bir insanı sevmekle başlar her şey; seni sevmekle güzelleşti dünyam.”",
  "“Yan yana olmasak bile aynı gökyüzünün altında kalbimiz bir atıyor.”",
  "“Gerçek aşk, birlikte yaşlanmayı hayal ederken bile gülümsemektir.”",
  "“27 Mart 2026'dan beri hayatımın en güzel mevsimini yaşıyorum.”"
];

function initDailyWidgets() {
  const now = new Date();
  const dayOfYear = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);

  const quoteEl = document.getElementById("dailyQuoteText");
  if (quoteEl) {
    quoteEl.innerText = DAILY_QUOTES_POOL[dayOfYear % DAILY_QUOTES_POOL.length];
  }

  const onThisDayEl = document.getElementById("onThisDayText");
  if (onThisDayEl) {
    const start = new Date("2026-03-27T17:54:00");
    const diffDays = Math.max(0, Math.floor((now - start) / 86400000));
    if (now.getDate() === 27) {
      onThisDayEl.innerText = `🎉 Bugün ayın 27'si! Hikâyemizin başladığı o özel günün aylık yıl dönümü kutlu olsun sevgilim! ❤️`;
    } else {
      onThisDayEl.innerText = `✨ 27.03.2026'dan bu yana tam ${diffDays} gündür aynı hikâyeyi yazıyoruz. Her günümüz ayrı bir hatıra!`;
    }
  }

  checkSpecialAnniversaryCelebration();
}

function revealLoveCard() {
  const resEl = document.getElementById("dailyLoveCardResult");
  if (!resEl) return;
  const pick = LOVE_CARDS_POOL[Math.floor(Math.random() * LOVE_CARDS_POOL.length)];
  resEl.innerText = pick;
  if (typeof spawnBurst === "function") {
    spawnBurst(window.innerWidth / 2, window.innerHeight * 0.5);
  }
}

function checkSpecialAnniversaryCelebration() {
  const now = new Date();
  const d = now.getDate();
  const m = now.getMonth() + 1;
  const key = `celebrated_${now.getFullYear()}_${m}_${d}`;
  if (localStorage.getItem(key)) return;

  let msg = "";
  if (m === 3 && d === 27) {
    msg = "Bugün 27 Mart! Hikâyemizin başladığı o mucizevi günün yıl dönümü kutlu olsun sevgilim! ❤️💍";
  } else if (m === 7 && d === 3) {
    msg = "İyi ki doğdun İlayda'm! Hayatımın en güzel hediyesi, doğum günün kutlu olsun! 🎂💖";
  } else if (m === 9 && d === 10) {
    msg = "İyi ki doğdun Mert! Birlikte nice mutlu, huzurlu yaşlara sevgilim! 🥳💙";
  } else if (d === 27) {
    msg = "Bugün ayın 27'si! Birlikteliğimizin yeni bir ayı daha kutlu olsun sevgilim! ✨❤️";
  }

  if (msg) {
    localStorage.setItem(key, "1");
    const overlay = document.getElementById("anniversaryCelebrationOverlay");
    const msgEl = document.getElementById("annivCelebrationMsg");
    if (overlay && msgEl) {
      msgEl.innerText = msg;
      overlay.classList.remove("hidden");
      if (typeof triggerFireworks === "function") triggerFireworks(8);
      if (typeof spawnConfetti === "function") spawnConfetti(36);
    }
  }
}

function closeAnniversaryOverlay() {
  const overlay = document.getElementById("anniversaryCelebrationOverlay");
  if (overlay) overlay.classList.add("hidden");
}

/* SENİ SEVMEMİN SEBEPLERİ ANI KAVANOZU */
const DEFAULT_JAR_REASONS = [
  { text: "Gülüşün en yorgun günümü bile tek saniyede güzelleştiriyor ✨", author: "Mert" },
  { text: "27.03.2026'dan beri hayatıma kattığın huzur ve güven için ❤️", author: "Mert" },
  { text: "En küçük detaylarda bile beni düşünüp mutlu etmeyi başardığın için 🥰", author: "İlayda" },
  { text: "Seninle konuşurken zamanın nasıl geçtiğini hiç anlamadığım için 💫", author: "Mert" },
  { text: "Zor anlarımda bile elimi hiç bırakmayıp yanımda durduğun için 🤍", author: "İlayda" },
  { text: "Geleceğe dair kurduğumuz ev ve seyahat hayallerinin en güzel parçası olduğun için 🏡", author: "Mert" },
  { text: "Tilki ve tavşan gibi birbirimizi her halimizle tamamladığımız için 🦊🐰", author: "Mert" },
  { text: "Sesini duyduğum anda bütün stresimin yerini mutluluğa bırakması için 🎶", author: "İlayda" },
  { text: "Gözlerime baktığında bana dünyadaki en şanslı insan olduğumu hissettirdiğin için 💖", author: "Mert" },
  { text: "Her halimle beni olduğum gibi kabul edip sevdiğin için 🌹", author: "İlayda" }
];
let customJarReasons = [];
let lastJarIndex = -1;

function loveJarUrl() {
  return `${FIREBASE_DB_URL}/shared_love_jar.json`;
}

async function loadLoveJarReasons() {
  try {
    const res = await fetch(loveJarUrl());
    const data = await res.json();
    customJarReasons = data ? Object.values(data) : [];
  } catch (_e) {}
}

function pullFromLoveJar() {
  const jarBtn = document.getElementById("loveJarBtn");
  const resultEl = document.getElementById("jarPaperResult");
  if (jarBtn) {
    jarBtn.classList.remove("jar-shake");
    void jarBtn.offsetWidth;
    jarBtn.classList.add("jar-shake");
  }

  const allReasons = [...DEFAULT_JAR_REASONS, ...customJarReasons];
  if (allReasons.length === 0) return;

  let idx = Math.floor(Math.random() * allReasons.length);
  if (allReasons.length > 1 && idx === lastJarIndex) {
    idx = (idx + 1) % allReasons.length;
  }
  lastJarIndex = idx;

  const picked = allReasons[idx];
  const authorBadge = picked.author === "İlayda" ? "💖 İlayda'nın Notu" : "💙 Mert'in Notu";
  if (resultEl) {
    resultEl.innerHTML = `<div style="font-size:12px;color:var(--accent-gold);margin-bottom:6px;">${authorBadge} · #${idx + 1}</div>“${escapeNoteHtml(picked.text)}”`;
  }
  if (jarBtn) {
    const rect = jarBtn.getBoundingClientRect();
    spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
  }
}

async function addReasonToLoveJar() {
  const input = document.getElementById("newJarReasonInput");
  const authorSel = document.getElementById("jarAuthorSelect");
  const statusEl = document.getElementById("jarStatusText");
  const text = (input.value || "").trim();
  const author = authorSel ? authorSel.value : "Mert";
  if (!text) return;

  try {
    await fetch(loveJarUrl(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, author, ts: Date.now() })
    });
    input.value = "";
    statusEl.innerText = "✨ Yeni sevgi sebebin kavanoza eklendi!";
    await loadLoveJarReasons();
    pullFromLoveJar();
  } catch (_e) {
    statusEl.innerText = "Bağlantı hatası.";
  }
}

/* ZAMAN KAPSÜLÜ MEKTUPLARI */
let selectedCapsuleAuthor = "Mert";
let capsuleCountdownTimer = null;

function timeCapsuleUrl() {
  return `${FIREBASE_DB_URL}/shared_time_capsules.json`;
}

function setCapsuleAuthor(author) {
  selectedCapsuleAuthor = author;
  document.getElementById("capAuthorMert").classList.toggle("active-mert", author === "Mert");
  document.getElementById("capAuthorIlayda").classList.toggle("active-ilayda", author === "İlayda");
}

function openTimeCapsuleModal() {
  document.getElementById("timeCapsuleModalBackdrop").classList.remove("hidden");
  const drop = document.getElementById("controlMenuDropdown");
  if (drop) drop.classList.add("hidden-menu");

  const dtInput = document.getElementById("capsuleUnlockInput");
  if (dtInput && !dtInput.value) {
    const nextWeek = new Date(Date.now() + 7 * 86400000);
    const pad = (n) => String(n).padStart(2, "0");
    dtInput.value = `${nextWeek.getFullYear()}-${pad(nextWeek.getMonth() + 1)}-${pad(nextWeek.getDate())}T${pad(nextWeek.getHours())}:${pad(nextWeek.getMinutes())}`;
  }

  loadTimeCapsules();
  if (capsuleCountdownTimer) clearInterval(capsuleCountdownTimer);
  capsuleCountdownTimer = setInterval(updateCapsuleCountdowns, 1000);
}

function closeTimeCapsuleModal() {
  document.getElementById("timeCapsuleModalBackdrop").classList.add("hidden");
  if (capsuleCountdownTimer) {
    clearInterval(capsuleCountdownTimer);
    capsuleCountdownTimer = null;
  }
}

async function saveTimeCapsule() {
  const titleEl = document.getElementById("capsuleTitleInput");
  const dtEl = document.getElementById("capsuleUnlockInput");
  const msgEl = document.getElementById("capsuleMessageInput");
  const statusEl = document.getElementById("capsuleStatusText");
  const btn = document.getElementById("saveCapsuleBtn");

  const title = (titleEl.value || "").trim() || "Geleceğe Mühürlü Mektup 💌";
  const dtVal = dtEl.value;
  const message = (msgEl.value || "").trim();

  if (!dtVal || !message) {
    statusEl.innerText = "Lütfen açılış tarihini ve mektup metnini girin!";
    return;
  }

  const unlockTs = new Date(dtVal).getTime();
  if (isNaN(unlockTs)) {
    statusEl.innerText = "Geçerli bir tarih seçin.";
    return;
  }

  btn.disabled = true;
  statusEl.innerText = "Zaman kapsülü mühürleniyor...";

  try {
    await fetch(timeCapsuleUrl(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        author: selectedCapsuleAuthor,
        title,
        unlockTs,
        unlockLabel: new Date(unlockTs).toLocaleString("tr-TR", {
          day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit"
        }),
        message,
        createdAt: Date.now()
      })
    });
    titleEl.value = "";
    msgEl.value = "";
    statusEl.innerText = "🔒 Zaman kapsülü başarıyla mühürlendi!";
    spawnBurst(window.innerWidth / 2, window.innerHeight * 0.45);
    await loadTimeCapsules();
  } catch (_e) {
    statusEl.innerText = "Bağlantı hatası.";
  } finally {
    btn.disabled = false;
  }
}

async function deleteTimeCapsule(id) {
  await fetch(`${FIREBASE_DB_URL}/shared_time_capsules/${encodeURIComponent(id)}.json`, { method: "DELETE" });
  await loadTimeCapsules();
}

function updateCapsuleCountdowns() {
  document.querySelectorAll("[data-capsule-unlock]").forEach((el) => {
    const unlockTs = Number(el.getAttribute("data-capsule-unlock"));
    const diff = unlockTs - Date.now();
    if (diff <= 0) {
      el.innerText = "🔓 Kilidi Açıldı! Kapatıp tekrar açarak okuyabilirsin ✨";
    } else {
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      el.innerText = `⏳ Açılmasına: ${d} Gün ${h} Saat ${m} Dk ${s} Sn`;
    }
  });
}

async function loadTimeCapsules() {
  const feed = document.getElementById("timeCapsulesFeed");
  if (!feed) return;
  try {
    const res = await fetch(timeCapsuleUrl());
    const data = await res.json();
    if (!data) {
      feed.innerHTML = "<p style='font-size:13.5px;opacity:0.75;text-align:center;'>Henüz mühürlenmiş bir zaman kapsülü yok. ⏳</p>";
      return;
    }

    const list = Object.entries(data)
      .map(([id, item]) => ({ id, ...item }))
      .sort((a, b) => (a.unlockTs || 0) - (b.unlockTs || 0));

    feed.innerHTML = "";
    const now = Date.now();

    list.forEach((item) => {
      const isMert = item.author === "Mert";
      const isUnlocked = now >= (item.unlockTs || 0);
      const card = document.createElement("div");
      card.className = `note-bubble ${isMert ? "from-mert" : "from-ilayda"}`;

      if (isUnlocked) {
        card.innerHTML = `
          <div class="note-meta">
            <span style="color:#80ed99;">🔓 ${escapeNoteHtml(item.title)} · (${isMert ? "💙 Mert" : "💖 İlayda"})</span>
            <button type="button" class="note-del-btn" onclick="deleteTimeCapsule('${item.id}')">Sil</button>
          </div>
          <div style="font-size:12px;color:var(--accent-gold);margin-bottom:6px;">Açılış Tarihi: ${escapeNoteHtml(item.unlockLabel || "")}</div>
          <div style="font-size:14.5px;color:#fff;background:rgba(246,189,96,0.1);padding:12px;border-radius:12px;border:1px solid rgba(246,189,96,0.35);">
            ${escapeNoteHtml(item.message)}
          </div>
        `;
      } else {
        card.innerHTML = `
          <div class="note-meta">
            <span style="color:var(--accent-gold);">🔒 ${escapeNoteHtml(item.title)} · (${isMert ? "💙 Mert" : "💖 İlayda"})</span>
            <button type="button" class="note-del-btn" onclick="deleteTimeCapsule('${item.id}')">Sil</button>
          </div>
          <div style="font-size:12.5px;color:var(--text-muted);margin-bottom:6px;">📅 Hedef Tarih: ${escapeNoteHtml(item.unlockLabel || "")}</div>
          <div data-capsule-unlock="${item.unlockTs}" style="font-size:13.5px;font-weight:700;color:#72efdd;background:rgba(12,5,16,0.6);padding:10px 12px;border-radius:12px;border:1px dashed rgba(246,189,96,0.4);">
            ⏳ Hesaplanıyor...
          </div>
        `;
      }
      feed.appendChild(card);
    });
    updateCapsuleCountdowns();
  } catch (_e) {}
}

/* ORTAK ANI HARİTAMIZ (GİTTİĞİMİZ & GİDECEĞİMİZ YERLER) */
let currentPlaceFilter = "all";

function placesMapUrl() {
  return `${FIREBASE_DB_URL}/shared_places_map.json`;
}

function openPlacesModal() {
  document.getElementById("placesModalBackdrop").classList.remove("hidden");
  const drop = document.getElementById("controlMenuDropdown");
  if (drop) drop.classList.add("hidden-menu");
  loadPlacesList();
}

function closePlacesModal() {
  document.getElementById("placesModalBackdrop").classList.add("hidden");
}

function setPlaceFilter(filter) {
  currentPlaceFilter = filter;
  document.getElementById("placeFilterAll").classList.toggle("active-mode", filter === "all");
  document.getElementById("placeFilterVisited").classList.toggle("active-mode", filter === "visited");
  document.getElementById("placeFilterWishlist").classList.toggle("active-mode", filter === "wishlist");
  loadPlacesList();
}

async function addPlaceItem() {
  const nameInput = document.getElementById("placeNameInput");
  const statusSel = document.getElementById("placeStatusSelect");
  const noteInput = document.getElementById("placeNoteInput");

  const name = (nameInput.value || "").trim();
  const status = statusSel ? statusSel.value : "visited";
  const note = (noteInput.value || "").trim();
  if (!name) return;

  try {
    await fetch(placesMapUrl(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, status, note, ts: Date.now() })
    });
    nameInput.value = "";
    noteInput.value = "";
    await loadPlacesList();
  } catch (_e) {}
}

async function togglePlaceStatus(id, currentStatus) {
  const nextStatus = currentStatus === "visited" ? "wishlist" : "visited";
  await fetch(`${FIREBASE_DB_URL}/shared_places_map/${encodeURIComponent(id)}.json`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: nextStatus })
  });
  await loadPlacesList();
}

async function deletePlaceItem(id) {
  await fetch(`${FIREBASE_DB_URL}/shared_places_map/${encodeURIComponent(id)}.json`, { method: "DELETE" });
  await loadPlacesList();
}

async function loadPlacesList() {
  const container = document.getElementById("placesListContainer");
  if (!container) return;
  try {
    const res = await fetch(placesMapUrl());
    const data = await res.json();
    if (!data) {
      container.innerHTML = "<p style='font-size:13.5px;opacity:0.75;text-align:center;'>Henüz mekân veya şehir eklenmemiş. 📍</p>";
      return;
    }

    let list = Object.entries(data)
      .map(([id, item]) => ({ id, ...item }))
      .sort((a, b) => (b.ts || 0) - (a.ts || 0));

    if (currentPlaceFilter !== "all") {
      list = list.filter(item => item.status === currentPlaceFilter);
    }

    if (list.length === 0) {
      container.innerHTML = "<p style='font-size:13.5px;opacity:0.75;text-align:center;'>Bu filtrede kayıt bulunamadı.</p>";
      return;
    }

    container.innerHTML = "";
    list.forEach((item) => {
      const isVisited = item.status === "visited";
      const card = document.createElement("div");
      card.className = "note-bubble";
      card.style.borderLeft = isVisited ? "4px solid #80ed99" : "4px solid #f6bd60";
      card.innerHTML = `
        <div class="note-meta">
          <span style="color:${isVisited ? "#80ed99" : "#f6bd60"};font-size:14.5px;">
            ${isVisited ? "✅" : "🗺️"} ${escapeNoteHtml(item.name)}
          </span>
          <div style="display:flex;gap:6px;">
            <button type="button" class="note-del-btn" onclick="togglePlaceStatus('${item.id}', '${item.status}')">
              ${isVisited ? "Gideceğize Al" : "Gittik Yap"}
            </button>
            <button type="button" class="note-del-btn" onclick="deletePlaceItem('${item.id}')">Sil</button>
          </div>
        </div>
        ${item.note ? `<div style="font-size:13.5px;color:var(--text-muted);">${escapeNoteHtml(item.note)}</div>` : ""}
      `;
      container.appendChild(card);
    });
  } catch (_e) {}
}

/* BUGÜN NE YAPALIM? AKTİVİTE ÇARKI */
const WHEEL_ACTIVITIES = [
  "☕ Kahve & Tatlı Keyfi",
  "🎬 Birlikte Film Gecesi",
  "🚶‍♂️ Uzun Sahil Yürüyüşü",
  "🍕 Pizza & Sohbet",
  "🎮 Oyun Turnuvası",
  "📸 Yeni Fotoğraf Çekimi",
  "🎶 Şarkı Dinleyip Dans",
  "💌 Birbirimize Not Yazalım"
];
const WHEEL_COLORS = ["#ff4d79", "#c9184a", "#f6bd60", "#7209b7", "#3a86ff", "#ff758f", "#2ec4b6", "#e09f3e"];
let wheelAngle = 0;
let isWheelSpinning = false;

function openWheelModal() {
  document.getElementById("wheelModalBackdrop").classList.remove("hidden");
  const drop = document.getElementById("controlMenuDropdown");
  if (drop) drop.classList.add("hidden-menu");
  drawActivityWheel();
}

function closeWheelModal() {
  document.getElementById("wheelModalBackdrop").classList.add("hidden");
}

function drawActivityWheel() {
  const canvas = document.getElementById("activityWheelCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const radius = cx - 4;
  const arc = (Math.PI * 2) / WHEEL_ACTIVITIES.length;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  WHEEL_ACTIVITIES.forEach((label, i) => {
    const startAngle = wheelAngle + i * arc;
    const endAngle = startAngle + arc;

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, startAngle, endAngle);
    ctx.closePath();
    ctx.fillStyle = WHEEL_COLORS[i % WHEEL_COLORS.length];
    ctx.fill();
    ctx.strokeStyle = "#140818";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(startAngle + arc / 2);
    ctx.textAlign = "right";
    ctx.fillStyle = "#fff";
    ctx.font = "bold 11.5px Plus Jakarta Sans, sans-serif";
    ctx.fillText(label, radius - 12, 4);
    ctx.restore();
  });
}

function spinActivityWheel() {
  if (isWheelSpinning) return;
  isWheelSpinning = true;
  const resEl = document.getElementById("wheelResultText");
  if (resEl) resEl.innerText = "🎡 Çark dönüyor...";

  const spinVelocity = 0.35 + Math.random() * 0.25;
  const duration = 3200;
  const startTime = performance.now();

  function animateWheel(now) {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const easeOut = 1 - Math.pow(1 - progress, 3);
    wheelAngle = easeOut * (Math.PI * 10 + spinVelocity * 20);
    drawActivityWheel();

    if (progress < 1) {
      requestAnimationFrame(animateWheel);
    } else {
      isWheelSpinning = false;
      const arc = (Math.PI * 2) / WHEEL_ACTIVITIES.length;
      const normalized = ((Math.PI * 1.5 - wheelAngle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      const winIndex = Math.floor(normalized / arc) % WHEEL_ACTIVITIES.length;
      if (resEl) resEl.innerText = `🎉 Şansınıza Çıkan: ${WHEEL_ACTIVITIES[winIndex]}!`;
      if (typeof triggerFireworks === "function") triggerFireworks(4);
    }
  }
  requestAnimationFrame(animateWheel);
}

/* SESLİ MESAJ & ANI KAYDI (iPHONE / iOS SAFARI UYUMLU FORMAT) */
let selectedVoiceAuthor = "Mert";
let mediaRecorder = null;
let audioChunks = [];
let recordTimeout = null;

function voiceNotesUrl() {
  return `${FIREBASE_DB_URL}/shared_voice_notes.json`;
}

function setVoiceAuthor(author) {
  selectedVoiceAuthor = author;
  document.getElementById("voiceAuthorMert").classList.toggle("active-mert", author === "Mert");
  document.getElementById("voiceAuthorIlayda").classList.toggle("active-ilayda", author === "İlayda");
}

function openVoiceModal() {
  document.getElementById("voiceModalBackdrop").classList.remove("hidden");
  const drop = document.getElementById("controlMenuDropdown");
  if (drop) drop.classList.add("hidden-menu");
  loadVoiceNotes();
}

function closeVoiceModal() {
  document.getElementById("voiceModalBackdrop").classList.add("hidden");
}

function getSupportedAudioMimeType() {
  if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported) return "";
  const candidates = [
    "audio/mp4",
    "audio/aac",
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/ogg;codecs=opus"
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return "";
}

async function startVoiceRecording() {
  const statusEl = document.getElementById("voiceRecordStatus");
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    audioChunks = [];
    const preferredMime = getSupportedAudioMimeType();
    mediaRecorder = preferredMime
      ? new MediaRecorder(stream, { mimeType: preferredMime })
      : new MediaRecorder(stream);

    mediaRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) audioChunks.push(e.data);
    };

    mediaRecorder.onstop = async () => {
      stream.getTracks().forEach(t => t.stop());
      const actualMime = mediaRecorder.mimeType || preferredMime || "audio/mp4";
      const blob = new Blob(audioChunks, { type: actualMime });
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64Audio = reader.result;
        statusEl.innerText = "Sesli mesaj gönderiliyor...";
        const nowStr = new Date().toLocaleString("tr-TR", {
          day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit"
        });
        await fetch(voiceNotesUrl(), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            author: selectedVoiceAuthor,
            audio: base64Audio,
            mime: actualMime,
            date: nowStr,
            ts: Date.now()
          })
        });
        statusEl.innerText = "🎙️ Sesli mesaj kaydedildi!";
        loadVoiceNotes();
      };
      reader.readAsDataURL(blob);
    };

    mediaRecorder.start();
    document.getElementById("startRecordBtn").disabled = true;
    document.getElementById("stopRecordBtn").disabled = false;
    statusEl.innerText = "🔴 Kayıt yapılıyor... Konuşabilirsin sevgilim!";
    recordTimeout = setTimeout(stopVoiceRecording, 30000);
  } catch (_err) {
    statusEl.innerText = "❌ Mikrofon izni verilmedi veya cihaz desteklemiyor.";
  }
}

function stopVoiceRecording() {
  if (recordTimeout) clearTimeout(recordTimeout);
  if (mediaRecorder && mediaRecorder.state !== "inactive") {
    mediaRecorder.stop();
  }
  document.getElementById("startRecordBtn").disabled = false;
  document.getElementById("stopRecordBtn").disabled = true;
}

async function deleteVoiceNote(id) {
  await fetch(`${FIREBASE_DB_URL}/shared_voice_notes/${encodeURIComponent(id)}.json`, { method: "DELETE" });
  loadVoiceNotes();
}

async function loadVoiceNotes() {
  const feed = document.getElementById("voiceNotesFeed");
  if (!feed) return;
  try {
    const res = await fetch(voiceNotesUrl());
    const data = await res.json();
    if (!data) {
      feed.innerHTML = "<p style='font-size:13.5px;opacity:0.75;text-align:center;'>Henüz sesli mesaj yok. İlk kaydı sen bırak! 🎙️</p>";
      return;
    }
    const list = Object.entries(data)
      .map(([id, item]) => ({ id, ...item }))
      .sort((a, b) => (b.ts || 0) - (a.ts || 0));

    feed.innerHTML = "";
    list.forEach(item => {
      const isMert = item.author === "Mert";
      const box = document.createElement("div");
      box.className = `note-bubble ${isMert ? "from-mert" : "from-ilayda"}`;
      box.innerHTML = `
        <div class="note-meta">
          <span style="color:${isMert ? "#72efdd" : "#ff9bc8"};">${isMert ? "💙 Mert" : "💖 İlayda"} · <small>${escapeNoteHtml(item.date || "")}</small></span>
          <button type="button" class="note-del-btn" onclick="deleteVoiceNote('${item.id}')">Sil</button>
        </div>
        <audio controls playsinline preload="metadata" src="${item.audio}" style="width:100%;height:38px;margin-top:6px;"></audio>
      `;
      feed.appendChild(box);
    });
  } catch (_e) {}
}

/* FOTOĞRAF TAKVİMİ */
function openCalendarModal() {
  document.getElementById("calendarModalBackdrop").classList.remove("hidden");
  const drop = document.getElementById("controlMenuDropdown");
  if (drop) drop.classList.add("hidden-menu");
  loadPhotoCalendar();
}

function closeCalendarModal() {
  document.getElementById("calendarModalBackdrop").classList.add("hidden");
}

async function loadPhotoCalendar() {
  const container = document.getElementById("photoCalendarContainer");
  if (!container) return;
  container.innerHTML = "<p style='text-align:center;font-size:13.5px;'>Takvim hazırlanıyor...</p>";
  try {
    const res = await fetch(`${FIREBASE_DB_URL}/shared_cloud_gallery.json`);
    const data = await res.json();
    if (!data) {
      container.innerHTML = "<p style='text-align:center;font-size:13.5px;opacity:0.75;'>Henüz bulut galerisine fotoğraf yüklenmemiş. 📸</p>";
      return;
    }

    const grouped = {};
    Object.values(data).forEach(item => {
      const d = item.date || "Tarihsiz Anılar";
      if (!grouped[d]) grouped[d] = [];
      grouped[d].push(item);
    });

    container.innerHTML = "";
    Object.entries(grouped).forEach(([dateKey, photos]) => {
      const groupDiv = document.createElement("div");
      groupDiv.style.background = "rgba(255,255,255,0.04)";
      groupDiv.style.border = "1px solid rgba(246,189,96,0.28)";
      groupDiv.style.borderRadius = "16px";
      groupDiv.style.padding = "12px";

      const header = document.createElement("div");
      header.style.fontWeight = "700";
      header.style.color = "var(--accent-gold)";
      header.style.marginBottom = "10px";
      header.innerText = `📅 ${dateKey} (${photos.length} Fotoğraf)`;
      groupDiv.appendChild(header);

      const row = document.createElement("div");
      row.style.display = "flex";
      row.style.gap = "8px";
      row.style.overflowX = "auto";

      photos.forEach(p => {
        const img = document.createElement("img");
        img.src = p.image;
        img.style.width = "88px";
        img.style.height = "88px";
        img.style.objectFit = "cover";
        img.style.borderRadius = "12px";
        img.style.cursor = "zoom-in";
        img.onclick = () => openImageLightboxDirect(p.image, p.caption || dateKey);
        row.appendChild(img);
      });

      groupDiv.appendChild(row);
      container.appendChild(groupDiv);
    });
  } catch (_e) {}
}

/* BİR GÜN BİRLİKTE / ORTAK PLANLAR LİSTESİ */
let customBucketList = [];
let currentBucketFilter = "all";

function bucketListUrl() {
  return `${FIREBASE_DB_URL}/shared_bucket_list.json`;
}

function setBucketFilter(filter) {
  currentBucketFilter = filter;
  const map = { all: "bucketFilterAll", todo: "bucketFilterTodo", done: "bucketFilterDone" };
  Object.entries(map).forEach(([k, id]) => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle("active-mode", k === filter);
  });
  renderCustomBucketList();
}

async function addCustomBucketItem() {
  const input = document.getElementById("newBucketInput");
  if (!input) return;
  const text = (input.value || "").trim();
  if (!text) return;

  input.value = "";
  try {
    await fetch(bucketListUrl(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: text,
        done: false,
        ts: Date.now()
      })
    });
    await loadCustomBucketList();
    if (typeof spawnBurst === "function") {
      spawnBurst(window.innerWidth / 2, window.innerHeight * 0.45);
    }
  } catch (_e) {}
}

async function toggleCustomBucketItem(id, currentDone) {
  try {
    await fetch(`${FIREBASE_DB_URL}/shared_bucket_list/${encodeURIComponent(id)}.json`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ done: !currentDone })
    });
    await loadCustomBucketList();
  } catch (_e) {}
}

async function deleteCustomBucketItem(id, event) {
  if (event) event.stopPropagation();
  try {
    await fetch(`${FIREBASE_DB_URL}/shared_bucket_list/${encodeURIComponent(id)}.json`, {
      method: "DELETE"
    });
    await loadCustomBucketList();
  } catch (_e) {}
}

function renderCustomBucketList() {
  const grid = document.getElementById("customBucketGrid");
  const progText = document.getElementById("bucketProgressText");
  const progBar = document.getElementById("bucketProgressBar");
  if (!grid) return;

  const totalCount = customBucketList.length;
  const doneCount = customBucketList.filter(item => item.done).length;
  const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  if (progText) progText.innerText = `${doneCount} / ${totalCount} Gerçekleşti`;
  if (progBar) progBar.style.width = `${pct}%`;

  const filtered = customBucketList.filter(item => {
    if (currentBucketFilter === "todo") return !item.done;
    if (currentBucketFilter === "done") return Boolean(item.done);
    return true;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<p style="grid-column:1/-1; text-align:center; font-size:13.5px; opacity:0.7; padding:24px 0;">
      ${totalCount === 0 ? "Henüz plan eklenmedi. Yukarıdan ilk hayalinizi ekleyin! ❤️" : "Bu kategoride henüz plan yok."}
    </p>`;
    return;
  }

  grid.innerHTML = "";
  filtered.forEach(item => {
    const card = document.createElement("div");
    card.className = "dream-item" + (item.done ? " checked" : "");
    card.style.display = "flex";
    card.style.justifyContent = "space-between";
    card.style.alignItems = "center";
    card.style.gap = "10px";
    card.onclick = () => toggleCustomBucketItem(item.id, Boolean(item.done));

    const label = document.createElement("span");
    label.style.flex = "1";
    label.innerHTML = `${item.done ? "✅" : "✨"} <span style="${item.done ? "text-decoration:line-through; opacity:0.78;" : ""}">${escapeNoteHtml(item.text)}</span>`;

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.innerText = "✕";
    delBtn.title = "Sil";
    delBtn.style.marginTop = "0";
    delBtn.style.padding = "4px 9px";
    delBtn.style.fontSize = "12px";
    delBtn.style.background = "rgba(255,255,255,0.08)";
    delBtn.style.color = "var(--text-muted)";
    delBtn.style.borderRadius = "8px";
    delBtn.style.boxShadow = "none";
    delBtn.onclick = (e) => deleteCustomBucketItem(item.id, e);

    card.appendChild(label);
    card.appendChild(delBtn);
    grid.appendChild(card);
  });
}

async function loadCustomBucketList() {
  try {
    const res = await fetch(bucketListUrl());
    const data = await res.json();
    if (!data) {
      customBucketList = [];
    } else {
      customBucketList = Object.entries(data)
        .map(([id, item]) => ({ id, ...item }))
        .sort((a, b) => (b.ts || 0) - (a.ts || 0));
    }
    renderCustomBucketList();
  } catch (_e) {}
}

let bgFeaturesStarted = false;
function startBackgroundFeatures() {
  if (bgFeaturesStarted) return;
  bgFeaturesStarted = true;

  loadCustomBucketList();
  loadLoveJarReasons();
  setInterval(() => {
    if (isAppUnlocked) loadCustomBucketList();
  }, 10000);

  const savedRoom = localStorage.getItem("sevgilimLastChatRoom");
  if (savedRoom) {
    joinLiveChatRoom(savedRoom, true);
  }
}

window.addEventListener("DOMContentLoaded", () => {
  if (localStorage.getItem("sevgilimSessionUnlocked") === "1") {
    unlockApplication(true);
  }
});