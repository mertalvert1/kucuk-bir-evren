/* ==========================================
   GÜNLÜK SÜRPRİZLER, ÇARK, SESLİ MESAJ & TAKVİM (features.js)
   ========================================== */

/* 0. ÜST MENÜ KAYDIRMA TAKİBİ (SCROLLSPY) */
window.addEventListener("scroll", () => {
  const navLinks = document.querySelectorAll("#catNav a");
  if (!navLinks.length) return;

  const scrollPos = window.scrollY + 180;
  let currentId = "sec-biz";

  document.querySelectorAll("section[id]").forEach((sec) => {
    if (scrollPos >= sec.offsetTop) {
      currentId = sec.id;
    }
  });

  navLinks.forEach((link) => {
    const href = link.getAttribute("href");
    link.classList.toggle("active", href === "#" + currentId);
  });
});

/* 1. GÜNLÜK SEVGİ KARTI, GÜNÜN SÖZÜ & ANI KÖŞESİ */
const LOVE_CARD_MESSAGES = [
  "💖 Bugün seni evrendeki tüm yıldızların toplamından bile daha çok seviyorum!",
  "🥰 Gülüşün aklıma geldiği an dünyadaki bütün yorgunluğum bitiyor sevgilim.",
  "✨ İyi ki yollarımız kesişmiş, iyi ki kalbimin en güzel yeri sana ait!",
  "🌹 Seninle geçen her saniye, hayatımın en kıymetli hazinesi.",
  "💍 Geleceğe dair kurduğum en güzel hayalin başrolü hep sensin!",
  "🦊🐰 Tilki ve tavşanın hikâyesi gibi, ne olursa olsun hep yan yanayız!"
];

const DAILY_QUOTES = [
  "“Sen benim en güzel tesadüfüm, en doğru kararımsın.”",
  "“Bir insanın evi duvarlar değil, sevdiğinin yanıdır.”",
  "“Gözlerine her baktığımda yeniden âşık oluyorum.”",
  "“Dünyanın en güzel manzarası, senin gülümsemen.”",
  "“Zaman seninle akarken her an bir ömre bedel.”"
];

const ON_THIS_DAY_NOTES = [
  "✨ 27.03.2026 saat 17:54'te başlayan hikâyemiz her geçen gün daha da güzelleşiyor.",
  "📸 İlk fotoğrafımızdaki heyecanımız bugün bile ilk günkü gibi taze!",
  "💌 Birlikte kurduğumuz her hayal, yarınlarımızın en güzel habercisi."
];

function revealLoveCard() {
  const box = document.getElementById("dailyLoveCardResult");
  if (!box) return;
  const pick = LOVE_CARD_MESSAGES[Math.floor(Math.random() * LOVE_CARD_MESSAGES.length)];
  box.innerText = pick;
  if (typeof spawnBurst === "function") {
    const r = box.getBoundingClientRect();
    spawnBurst(r.left + r.width / 2, r.top + r.height / 2);
  }
}

function initDailyWidgets() {
  const daySeed = Math.floor(Date.now() / 86400000);
  const qEl = document.getElementById("dailyQuoteText");
  const oEl = document.getElementById("onThisDayText");

  if (qEl) qEl.innerText = DAILY_QUOTES[daySeed % DAILY_QUOTES.length];
  if (oEl) oEl.innerText = ON_THIS_DAY_NOTES[daySeed % ON_THIS_DAY_NOTES.length];

  // 27 Mart Yıl Dönümü veya 3 Temmuz / 10 Eylül Doğum Günü Kutlaması
  const now = new Date();
  const m = now.getMonth() + 1;
  const d = now.getDate();
  let celebMsg = "";
  if (m === 3 && d === 27) celebMsg = "💍 Bugün 27 Mart! Hikâyemizin başladığı o en özel gün kutlu olsun sevgilim! ❤️";
  else if (m === 7 && d === 3) celebMsg = "🎂 İyi ki doğdun güzeller güzeli sevgilim İlayda! Seni çok seviyorum! 💖";
  else if (m === 9 && d === 10) celebMsg = "🥳 Bugün Mert'in doğum günü! Birlikte nice güzel yaşlara! 💙";

  if (celebMsg && !sessionStorage.getItem("celebShown")) {
    sessionStorage.setItem("celebShown", "1");
    const overlay = document.getElementById("anniversaryCelebrationOverlay");
    const msgEl = document.getElementById("annivCelebrationMsg");
    if (overlay && msgEl) {
      msgEl.innerText = celebMsg;
      overlay.classList.remove("hidden");
    }
  }
}

function closeAnniversaryOverlay() {
  const overlay = document.getElementById("anniversaryCelebrationOverlay");
  if (overlay) overlay.classList.add("hidden");
}

// Sayfa yüklendiğinde içerik açıksa hemen doldur
document.addEventListener("DOMContentLoaded", initDailyWidgets);

/* 2. BUGÜN NE YAPALIM? AKTİVİTE ÇARKI */
const WHEEL_ACTIVITIES = [
  "🎬 Birlikte Film İzleyelim",
  "☕ Kahve & Tatlı Keyfi",
  "🎮 Oyun Kapışması",
  "🚶‍♂️ Uzun Yürüyüş & Sohbet",
  "🍳 Birlikte Yemek Yapalım",
  "📸 Yeni Fotoğraf Çekilelim",
  "🎶 Şarkı Dinleyip Dans Edelim",
  "🍦 Dondurma / Gece Turu"
];
const WHEEL_COLORS = ["#ff4d79", "#f6bd60", "#4cc9f0", "#c77dff", "#ff758f", "#80ed99", "#ff9f1c", "#4361ee"];
let wheelAngle = 0;
let wheelSpinning = false;

function drawActivityWheel() {
  const canvas = document.getElementById("activityWheelCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const r = cx - 4;
  const slice = (Math.PI * 2) / WHEEL_ACTIVITIES.length;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  WHEEL_ACTIVITIES.forEach((label, i) => {
    const start = wheelAngle + i * slice;
    const end = start + slice;

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, start, end);
    ctx.closePath();
    ctx.fillStyle = WHEEL_COLORS[i % WHEEL_COLORS.length];
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#140818";
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(start + slice / 2);
    ctx.textAlign = "right";
    ctx.fillStyle = "#120614";
    ctx.font = "bold 11.5px sans-serif";
    ctx.fillText(label, r - 12, 4);
    ctx.restore();
  });
}

function openWheelModal() {
  document.getElementById("wheelModalBackdrop").classList.remove("hidden");
  const menu = document.getElementById("controlMenuDropdown");
  if (menu) menu.classList.add("hidden-menu");
  drawActivityWheel();
}

function closeWheelModal() {
  document.getElementById("wheelModalBackdrop").classList.add("hidden");
}

function spinActivityWheel() {
  if (wheelSpinning) return;
  wheelSpinning = true;
  const resEl = document.getElementById("wheelResultText");
  resEl.innerText = "Çark dönüyor... 🎡";

  const extraSpin = (5 + Math.random() * 4) * Math.PI * 2;
  const startAngle = wheelAngle;
  const duration = 2800;
  const startTime = performance.now();

  function animate(now) {
    const elapsed = now - startTime;
    const t = Math.min(1, elapsed / duration);
    const easeOut = 1 - Math.pow(1 - t, 3);
    wheelAngle = startAngle + extraSpin * easeOut;
    drawActivityWheel();

    if (t < 1) {
      requestAnimationFrame(animate);
    } else {
      wheelSpinning = false;
      const slice = (Math.PI * 2) / WHEEL_ACTIVITIES.length;
      const pointerAngle = (Math.PI * 1.5 - (wheelAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const pickedIdx = Math.floor(pointerAngle / slice) % WHEEL_ACTIVITIES.length;
      resEl.innerText = `🎉 Şansımıza Çıkan: ${WHEEL_ACTIVITIES[pickedIdx]}!`;
      if (typeof triggerFireworks === "function") triggerFireworks(5);
      if (typeof spawnConfetti === "function") spawnConfetti(22);
    }
  }
  requestAnimationFrame(animate);
}

/* 3. ORTAK SESLİ MESAJLAR (FIREBASE) */
let voiceAuthor = "Mert";
let mediaRecorder = null;
let audioChunks = [];
let recordTimeout = null;

function setVoiceAuthor(author) {
  voiceAuthor = author;
  document.getElementById("voiceAuthorMert").classList.toggle("active-mert", author === "Mert");
  document.getElementById("voiceAuthorIlayda").classList.toggle("active-ilayda", author === "İlayda");
}

function openVoiceModal() {
  document.getElementById("voiceModalBackdrop").classList.remove("hidden");
  const menu = document.getElementById("controlMenuDropdown");
  if (menu) menu.classList.add("hidden-menu");
  loadVoiceNotes();
}

function closeVoiceModal() {
  document.getElementById("voiceModalBackdrop").classList.add("hidden");
}

async function startVoiceRecording() {
  const statusEl = document.getElementById("voiceRecordStatus");
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRecorder = new MediaRecorder(stream);
    audioChunks = [];

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) audioChunks.push(e.data);
    };

    mediaRecorder.onstop = async () => {
      stream.getTracks().forEach((tr) => tr.stop());
      const blob = new Blob(audioChunks, { type: "audio/webm" });
      const reader = new FileReader();
      reader.onloadend = async () => {
        statusEl.innerText = "Ses kaydı buluta yükleniyor...";
        const nowStr = new Date().toLocaleString("tr-TR", {
          day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit"
        });
        await fetch(`${FIREBASE_DB_URL}/shared_voice_notes.json`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            author: voiceAuthor,
            audio: reader.result,
            date: nowStr,
            ts: Date.now()
          })
        });
        statusEl.innerText = "Sesli mesajın kaydedildi! 🎙️❤️";
        loadVoiceNotes();
      };
      reader.readAsDataURL(blob);
    };

    mediaRecorder.start();
    document.getElementById("startRecordBtn").disabled = true;
    document.getElementById("stopRecordBtn").disabled = false;
    statusEl.innerText = "🔴 Kaydediliyor... Konuşabilirsin sevgilim!";

    recordTimeout = setTimeout(() => {
      if (mediaRecorder && mediaRecorder.state === "recording") stopVoiceRecording();
    }, 30000);
  } catch (_e) {
    statusEl.innerText = "Mikrofon izni verilmedi veya cihaz desteklemiyor.";
  }
}

function stopVoiceRecording() {
  if (recordTimeout) clearTimeout(recordTimeout);
  if (mediaRecorder && mediaRecorder.state === "recording") {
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
    const res = await fetch(`${FIREBASE_DB_URL}/shared_voice_notes.json`);
    const data = await res.json();
    if (!data) {
      feed.innerHTML = "<p style='font-size:13.5px;opacity:0.75;text-align:center;'>Henüz sesli mesaj bırakılmamış. 🎙️</p>";
      return;
    }
    const list = Object.entries(data).map(([id, item]) => ({ id, ...item })).sort((a, b) => (b.ts || 0) - (a.ts || 0));
    feed.innerHTML = "";
    list.forEach((item) => {
      const isMert = item.author === "Mert";
      const box = document.createElement("div");
      box.className = `note-bubble ${isMert ? "from-mert" : "from-ilayda"}`;
      box.innerHTML = `
        <div class="note-meta">
          <span style="color:${isMert ? "#72efdd" : "#ff9bc8"};">${isMert ? "💙 Mert" : "💖 İlayda"} · <small>${escapeNoteHtml(item.date || "")}</small></span>
          <button type="button" class="note-del-btn" onclick="deleteVoiceNote('${item.id}')">Sil</button>
        </div>
        <audio controls src="${item.audio}" style="width:100%;height:38px;margin-top:6px;"></audio>
      `;
      feed.appendChild(box);
    });
  } catch (_e) {}
}

/* 4. FOTOĞRAF TAKVİMİ */
function openCalendarModal() {
  document.getElementById("calendarModalBackdrop").classList.remove("hidden");
  const menu = document.getElementById("controlMenuDropdown");
  if (menu) menu.classList.add("hidden-menu");
  loadPhotoCalendar();
}

function closeCalendarModal() {
  document.getElementById("calendarModalBackdrop").classList.add("hidden");
}

async function loadPhotoCalendar() {
  const container = document.getElementById("photoCalendarContainer");
  if (!container) return;
  container.innerHTML = "<p style='text-align:center;opacity:0.75;'>Takvim yükleniyor...</p>";

  try {
    const res = await fetch(`${FIREBASE_DB_URL}/shared_cloud_gallery.json`);
    const data = await res.json();
    if (!data) {
      container.innerHTML = "<p style='text-align:center;opacity:0.75;'>Henüz bulut galerisinde tarihli fotoğraf yok. 📅</p>";
      return;
    }

    const grouped = {};
    Object.values(data).forEach((item) => {
      const d = item.date || "Tarihsiz Anılar";
      if (!grouped[d]) grouped[d] = [];
      grouped[d].push(item);
    });

    container.innerHTML = "";
    Object.entries(grouped).reverse().forEach(([dateStr, items]) => {
      const groupBox = document.createElement("div");
      groupBox.style.background = "rgba(255,255,255,0.05)";
      groupBox.style.border = "1px solid var(--card-border)";
      groupBox.style.borderRadius = "18px";
      groupBox.style.padding = "14px";

      const title = document.createElement("div");
      title.style.color = "var(--accent-gold)";
      title.style.fontWeight = "700";
      title.style.marginBottom = "10px";
      title.innerText = `📅 ${dateStr} (${items.length} Fotoğraf)`;
      groupBox.appendChild(title);

      const row = document.createElement("div");
      row.style.display = "grid";
      row.style.gridTemplateColumns = "repeat(auto-fill, minmax(110px, 1fr))";
      row.style.gap = "8px";

      items.forEach((p) => {
        const img = document.createElement("img");
        img.src = p.image;
        img.style.width = "100%";
        img.style.height = "95px";
        img.style.objectFit = "cover";
        img.style.borderRadius = "10px";
        img.style.cursor = "zoom-in";
        img.onclick = () => openImageLightboxDirect(p.image, `${dateStr} · ${p.caption || ""}`);
        row.appendChild(img);
      });

      groupBox.appendChild(row);
      container.appendChild(groupBox);
    });
  } catch (_e) {
    container.innerHTML = "<p style='text-align:center;color:#ff9bc8;'>Takvim yüklenirken hata oluştu.</p>";
  }
}

/* ==========================================
   ORTAK GELECEK PLANLARI (SABİT KUTU & FİLTRELİ)
   ========================================== */
let bucketFilterMode = "all";
let cachedBucketItems = [];

function setBucketFilter(mode) {
  bucketFilterMode = mode;
  const allBtn = document.getElementById("bucketFilterAll");
  const todoBtn = document.getElementById("bucketFilterTodo");
  const doneBtn = document.getElementById("bucketFilterDone");

  if (allBtn) allBtn.classList.toggle("active-mode", mode === "all");
  if (todoBtn) todoBtn.classList.toggle("active-mode", mode === "todo");
  if (doneBtn) doneBtn.classList.toggle("active-mode", mode === "done");

  renderCustomBucketList();
}

function renderCustomBucketList() {
  const grid = document.getElementById("customBucketGrid");
  const progText = document.getElementById("bucketProgressText");
  const progBar = document.getElementById("bucketProgressBar");
  if (!grid) return;

  const total = cachedBucketItems.length;
  const doneCount = cachedBucketItems.filter((x) => x.done).length;

  if (progText) progText.textContent = `${doneCount} / ${total} Gerçekleşti`;
  if (progBar) progBar.style.width = total > 0 ? `${Math.round((doneCount / total) * 100)}%` : "0%";

  const filtered = cachedBucketItems.filter((item) => {
    if (bucketFilterMode === "todo") return !item.done;
    if (bucketFilterMode === "done") return !!item.done;
    return true;
  });

  grid.innerHTML = "";

  if (!filtered.length) {
    const emptyMsg =
      total === 0
        ? "Henüz plan eklenmedi. Yukarıdan ilk hayalinizi ekleyin! ❤️"
        : "Bu sekmede gösterilecek madde yok ✨";
    grid.innerHTML = `<p style="grid-column:1/-1; text-align:center; font-size:13.5px; opacity:0.72; padding:26px 0;">${emptyMsg}</p>`;
    return;
  }

  filtered.forEach((item) => {
    const card = document.createElement("div");
    card.className = `dream-item ${item.done ? "done checked" : ""}`;
    card.style.cssText =
      "display:flex; align-items:center; justify-content:space-between; gap:10px; cursor:pointer; padding:12px 14px;";
    card.onclick = () => toggleCustomBucketItem(item.id, !!item.done);

    const left = document.createElement("span");
    left.style.cssText = item.done
      ? "text-decoration:line-through; opacity:0.68; font-size:14px;"
      : "font-size:14px;";
    left.textContent = `${item.done ? "✅" : "⬜"} ${item.text}`;

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.textContent = "×";
    delBtn.title = "Sil";
    delBtn.style.cssText =
      "margin-top:0; padding:0; background:rgba(255,255,255,0.08); border:none; color:#ff9bc8; width:24px; height:24px; border-radius:50%; cursor:pointer; font-size:15px; line-height:1; flex-shrink:0;";
    delBtn.onclick = (e) => deleteCustomBucketItem(e, item.id);

    card.appendChild(left);
    card.appendChild(delBtn);
    grid.appendChild(card);
  });
}

async function loadCustomBucketList() {
  if (typeof FIREBASE_DB_URL === "undefined") return;
  try {
    const res = await fetch(`${FIREBASE_DB_URL}/shared_bucket_list.json`);
    const data = await res.json();
    cachedBucketItems = data
      ? Object.entries(data)
          .map(([id, val]) => ({ id, ...val }))
          .sort((a, b) => (b.ts || 0) - (a.ts || 0))
      : [];
    renderCustomBucketList();
  } catch (_e) {}
}

async function addCustomBucketItem() {
  const input = document.getElementById("newBucketInput");
  if (!input || typeof FIREBASE_DB_URL === "undefined") return;

  const text = input.value.trim();
  if (!text) return;

  input.value = "";
  try {
    await fetch(`${FIREBASE_DB_URL}/shared_bucket_list.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: text,
        done: false,
        ts: Date.now()
      })
    });
    loadCustomBucketList();
  } catch (_e) {}
}

async function toggleCustomBucketItem(id, currentDone) {
  if (typeof FIREBASE_DB_URL === "undefined") return;
  const nextDone = !currentDone;

  try {
    await fetch(`${FIREBASE_DB_URL}/shared_bucket_list/${encodeURIComponent(id)}.json`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ done: nextDone })
    });
    if (nextDone && typeof spawnConfetti === "function") {
      spawnConfetti(16);
    }
    loadCustomBucketList();
  } catch (_e) {}
}

async function deleteCustomBucketItem(e, id) {
  e.stopPropagation();
  if (typeof FIREBASE_DB_URL === "undefined") return;

  try {
    await fetch(`${FIREBASE_DB_URL}/shared_bucket_list/${encodeURIComponent(id)}.json`, {
      method: "DELETE"
    });
    loadCustomBucketList();
  } catch (_e) {}
}

document.addEventListener("DOMContentLoaded", () => {
  loadCustomBucketList();
  setInterval(loadCustomBucketList, 8000);
});