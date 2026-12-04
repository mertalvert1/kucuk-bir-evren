const FIREBASE_DB_URL = "https://deneme-3439a-default-rtdb.firebaseio.com";

const music = document.getElementById("bgmusic");
const musicTag = document.getElementById("musicTag");
const isMobile = window.innerWidth <= 768;

/* HIZLI MENÜ AÇ/KAPA */
function toggleControlMenu(e){
e.stopPropagation();
const box = document.getElementById("controlMenuDropdown");
box.classList.toggle("hidden-menu");
}

document.addEventListener("click", (e) => {
const menu = document.getElementById("controlMenuDropdown");
const btn = document.getElementById("menuToggleBtn");
if(menu && !menu.contains(e.target) && !btn.contains(e.target)){
menu.classList.add("hidden-menu");
}
});

/* FOTOĞRAF SIKIŞTIRMA YARDIMCISI */
function compressImageToDataUrl(file, maxSide = 960, quality = 0.78){
return new Promise((resolve, reject) => {
const reader = new FileReader();
reader.onload = (ev) => {
const img = new Image();
img.onload = () => {
let w = img.width;
let h = img.height;
if(w > maxSide || h > maxSide){
if(w > h){ h = Math.round(h * maxSide / w); w = maxSide; }
else{ w = Math.round(w * maxSide / h); h = maxSide; }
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

function openImageLightboxDirect(src, caption){
const lb = document.getElementById("lightbox");
document.getElementById("lightboxImg").src = src;
document.getElementById("lightboxCaption").innerText = caption || "";
lb.classList.remove("hidden");
}

/* 1. RUH HALİ */
function setMood(moodText){
document.getElementById("customMoodInput").value = moodText;
}

async function saveMood(){
const input = document.getElementById("customMoodInput");
const disp = document.getElementById("currentMoodDisplay");
const mood = (input.value || "").trim();
if(!mood) return;
disp.innerHTML = `✨ Güncel Ruh Hali: ${mood}`;
try{
await fetch(`${FIREBASE_DB_URL.replace(/\/+$/, "")}/guncel_ruh_hali.json`, {
method: "PUT",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({ mood, updatedAt: Date.now() })
});
}catch(_e){}
spawnBurst(window.innerWidth / 2, window.innerHeight * 0.85);
}

async function loadMood(){
try{
const res = await fetch(`${FIREBASE_DB_URL.replace(/\/+$/, "")}/guncel_ruh_hali.json`);
const data = await res.json();
if(data && data.mood){
document.getElementById("currentMoodDisplay").innerHTML = `✨ Güncel Ruh Hali: ${data.mood}`;
}
}catch(_e){}
}

/* 2. DİZİ & FİLM TAKİBİ */
function openMovieModal(){
document.getElementById("movieModalBackdrop").classList.remove("hidden");
document.getElementById("controlMenuDropdown").classList.add("hidden-menu");
loadMovieList();
}

function closeMovieModal(){
document.getElementById("movieModalBackdrop").classList.add("hidden");
}

function movieListUrl(){
return `${FIREBASE_DB_URL.replace(/\/+$/, "")}/dizi_film_listesi.json`;
}

function singleMovieUrl(id){
return `${FIREBASE_DB_URL.replace(/\/+$/, "")}/dizi_film_listesi/${encodeURIComponent(id)}.json`;
}

async function addMovieItem(){
const input = document.getElementById("movieNameInput");
const name = (input.value || "").trim();
if(!name) return;

try{
await fetch(movieListUrl(), {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({ name, watched: false, ts: Date.now() })
});
input.value = "";
await loadMovieList();
}catch(_e){}
}

async function toggleMovieWatched(id, currentWatched){
try{
await fetch(`${FIREBASE_DB_URL.replace(/\/+$/, "")}/dizi_film_listesi/${encodeURIComponent(id)}.json`, {
method: "PATCH",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({ watched: !currentWatched })
});
await loadMovieList();
}catch(_e){}
}

async function deleteMovieItem(id){
try{
await fetch(singleMovieUrl(id), { method: "DELETE" });
await loadMovieList();
}catch(_e){}
}

async function loadMovieList(){
const container = document.getElementById("movieListContainer");
if(!container) return;
try{
const res = await fetch(movieListUrl());
const data = await res.json();
if(!data){
container.innerHTML = "<p style='font-size:13.5px;opacity:0.75;text-align:center;'>Henüz dizi veya film eklenmemiş. Yukarıdan ekleyebilirsin! 🎬</p>";
return;
}

const list = Object.entries(data).map(([id, item]) => ({ id, ...item })).sort((a,b)=>(b.ts||0)-(a.ts||0));
container.innerHTML = "";
list.forEach(item => {
const row = document.createElement("div");
row.style.display = "flex";
row.style.justifyContent = "space-between";
row.style.alignItems = "center";
row.style.padding = "10px 14px";
row.style.background = "rgba(255,255,255,0.06)";
row.style.border = "1px solid rgba(255,255,255,0.12)";
row.style.borderRadius = "12px";

const titleSpan = document.createElement("span");
titleSpan.style.fontSize = "14.5px";
titleSpan.style.fontWeight = "600";
titleSpan.style.color = item.watched ? "#80ed99" : "#fff";
titleSpan.innerText = `${item.name} (${item.watched ? "✅ İzlendi" : "⏳ İzlenmedi"})`;

const actionsDiv = document.createElement("div");
actionsDiv.style.display = "flex";
actionsDiv.style.gap = "6px";

const toggleBtn = document.createElement("button");
toggleBtn.type = "button";
toggleBtn.className = "note-del-btn";
toggleBtn.innerText = item.watched ? "İzlenmedi Yap" : "İzlendi Yap";
toggleBtn.onclick = () => toggleMovieWatched(item.id, item.watched);

const delBtn = document.createElement("button");
delBtn.type = "button";
delBtn.className = "note-del-btn";
delBtn.innerText = "Sil";
delBtn.onclick = () => deleteMovieItem(item.id);

actionsDiv.appendChild(toggleBtn);
actionsDiv.appendChild(delBtn);
row.appendChild(titleSpan);
row.appendChild(actionsDiv);
container.appendChild(row);
});
}catch(_e){}
}

/* ORTAK NOT PANOSU */
let selectedNoteAuthor = "Mert";
let pendingNotePhotoBase64 = "";

function openNotesModal(){
document.getElementById("notesModalBackdrop").classList.remove("hidden");
document.getElementById("controlMenuDropdown").classList.add("hidden-menu");
loadSharedNotes();
}

function closeNotesModal(){
document.getElementById("notesModalBackdrop").classList.add("hidden");
}

function sharedNotesUrl(){
return `${FIREBASE_DB_URL.replace(/\/+$/, "")}/shared_love_notes.json`;
}

function singleNoteUrl(id){
return `${FIREBASE_DB_URL.replace(/\/+$/, "")}/shared_love_notes/${encodeURIComponent(id)}.json`;
}

function setNoteAuthor(author){
selectedNoteAuthor = author;
document.getElementById("noteAuthorMert").classList.toggle("active-mert", author === "Mert");
document.getElementById("noteAuthorIlayda").classList.toggle("active-ilayda", author === "İlayda");
}

function escapeNoteHtml(str){
return String(str || "")
.replace(/&/g, "&amp;")
.replace(/</g, "&lt;")
.replace(/>/g, "&gt;")
.replace(/"/g, "&quot;")
.replace(/\n/g, "<br>");
}

async function handleNotePhotoSelect(e){
const file = e.target.files && e.target.files[0];
if(!file) return;
const statusEl = document.getElementById("sharedNoteStatus");
statusEl.style.color = "#ffd166";
statusEl.innerText = "Fotoğraf hazırlanıyor...";
try{
pendingNotePhotoBase64 = await compressImageToDataUrl(file, 900, 0.76);
document.getElementById("notePhotoPreviewImg").src = pendingNotePhotoBase64;
document.getElementById("notePhotoPreviewWrap").classList.remove("hidden");
statusEl.style.color = "#80ed99";
statusEl.innerText = "Fotoğraf eklendi, şimdi 'Notu Kaydet' basabilirsin 📷";
}catch(_e){
statusEl.style.color = "#ff9bc8";
statusEl.innerText = "Fotoğraf okunamadı.";
}
}

function clearNotePhotoSelection(){
pendingNotePhotoBase64 = "";
document.getElementById("notePhotoFile").value = "";
document.getElementById("notePhotoPreviewWrap").classList.add("hidden");
document.getElementById("notePhotoPreviewImg").src = "";
}

async function saveSharedNote(){
const input = document.getElementById("sharedNoteInput");
const statusEl = document.getElementById("sharedNoteStatus");
const btn = document.getElementById("saveSharedNoteBtn");
const text = (input.value || "").trim();

if(!text && !pendingNotePhotoBase64){
statusEl.style.color = "#ff9bc8";
statusEl.innerText = "Önce bir not yaz veya fotoğraf seç ❤️";
return;
}

btn.disabled = true;
statusEl.style.color = "#ffd166";
statusEl.innerText = "Kaydediliyor...";

const nowStr = new Date().toLocaleString("tr-TR", {
day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit"
});

try{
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
statusEl.style.color = "#80ed99";
statusEl.innerText = "Notun ve fotoğrafın kaydedildi! O girdiğinde hemen görecek 💌";
spawnBurst(window.innerWidth / 2, window.innerHeight * 0.45);
await loadSharedNotes();
}catch(_e){
statusEl.style.color = "#ff9bc8";
statusEl.innerText = "Kaydedilirken bağlantı hatası oluştu.";
}finally{
btn.disabled = false;
}
}

async function deleteSharedNote(id){
if(!id) return;
try{
await fetch(singleNoteUrl(id), { method: "DELETE" });
await loadSharedNotes();
}catch(_e){}
}

async function loadSharedNotes(){
const feed = document.getElementById("sharedNotesFeed");
if(!feed) return;
try{
const res = await fetch(sharedNotesUrl());
const data = await res.json();
if(!data){
feed.innerHTML = "<p style='font-size:13.5px;opacity:0.75;text-align:center;'>Henüz bırakılmış bir not yok. İlk notu sen bırak! ✨</p>";
return;
}

const list = Object.entries(data)
.map(([id, item]) => ({ id, ...item }))
.sort((a, b) => (b.ts || 0) - (a.ts || 0));

feed.innerHTML = "";
list.forEach((item) => {
const isMert = item.author === "Mert";
const bubble = document.createElement("div");
bubble.className = `note-bubble ${isMert ? "from-mert" : "from-ilayda"}`;
bubble.innerHTML = `
<div class="note-meta">
<span style="color:${isMert ? "#72efdd" : "#ff9bc8"};">${isMert ? "💙 Mert" : "💖 İlayda"} · <small style="opacity:0.75;font-weight:500;">${escapeNoteHtml(item.date || "")}</small></span>
<button type="button" class="note-del-btn" onclick="deleteSharedNote('${item.id}')" title="Notu Sil">Sil</button>
</div>
${item.text ? `<div style="font-size:14.5px;color:#fff;">${escapeNoteHtml(item.text)}</div>` : ""}
`;
if(item.image){
const imgEl = document.createElement("img");
imgEl.src = item.image;
imgEl.className = "note-attached-img";
imgEl.alt = "Not Fotoğrafı";
imgEl.onclick = () => openImageLightboxDirect(item.image, `${item.author} (${item.date || ""})`);
bubble.appendChild(imgEl);
}
feed.appendChild(bubble);
});
}catch(_e){}
}

/* ORTAK BULUT GALERİSİ */
function openCloudGalleryModal(){
document.getElementById("cloudGalleryBackdrop").classList.remove("hidden");
document.getElementById("controlMenuDropdown").classList.add("hidden-menu");
loadCloudGallery();
}

function closeCloudGalleryModal(){
document.getElementById("cloudGalleryBackdrop").classList.add("hidden");
}

function cloudGalleryUrl(){
return `${FIREBASE_DB_URL.replace(/\/+$/, "")}/shared_cloud_gallery.json`;
}

function singleCloudPhotoUrl(id){
return `${FIREBASE_DB_URL.replace(/\/+$/, "")}/shared_cloud_gallery/${encodeURIComponent(id)}.json`;
}

async function handleCloudGalleryUpload(e){
const files = Array.from(e.target.files || []);
if(files.length === 0) return;

const statusEl = document.getElementById("cloudGalleryStatus");
const capInput = document.getElementById("cloudPhotoCaptionInput");
const baseCaption = (capInput.value || "").trim();
const nowStr = new Date().toLocaleDateString("tr-TR");

statusEl.style.color = "#ffd166";
statusEl.innerText = `${files.length} fotoğraf galeriye yükleniyor...`;

try{
for(let i = 0; i < files.length; i++){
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
statusEl.style.color = "#80ed99";
statusEl.innerText = "Fotoğraflar ortak galeriye kaydedildi! ❤️";
spawnConfetti(isMobile ? 12 : 20);
await loadCloudGallery();
}catch(_e){
statusEl.style.color = "#ff9bc8";
statusEl.innerText = "Yükleme sırasında hata oluştu.";
}
}

async function deleteCloudPhoto(id){
if(!id) return;
try{
await fetch(singleCloudPhotoUrl(id), { method: "DELETE" });
await loadCloudGallery();
}catch(_e){}
}

async function loadCloudGallery(){
const grid = document.getElementById("cloudGalleryGrid");
if(!grid) return;
try{
const res = await fetch(cloudGalleryUrl());
const data = await res.json();
if(!data){
grid.innerHTML = "<p style='font-size:13.5px;opacity:0.75;grid-column:1/-1;text-align:center;'>Henüz bulut galerisine fotoğraf eklenmemiş. Yukarıdan telefonunuzdaki fotoğrafları ekleyebilirsiniz! 📸</p>";
return;
}

const list = Object.entries(data)
.map(([id, item]) => ({ id, ...item }))
.sort((a, b) => (b.ts || 0) - (a.ts || 0));

grid.innerHTML = "";
list.forEach((item) => {
const card = document.createElement("div");
card.className = "cloud-photo-card";

const img = document.createElement("img");
img.src = item.image;
img.alt = item.caption || "Anı";
img.onclick = () => openImageLightboxDirect(item.image, item.caption || "");

const footer = document.createElement("div");
footer.style.display = "flex";
footer.style.justifyContent = "space-between";
footer.style.alignItems = "center";
footer.style.gap = "6px";
footer.style.marginTop = "6px";

const cap = document.createElement("span");
cap.className = "cloud-photo-caption";
cap.style.marginTop = "0";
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
}catch(_e){}
}

function formatClock(sec){
const s = Math.max(0, Math.ceil(sec));
const m = Math.floor(s / 60);
const rem = s % 60;
return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

function triggerFireworks(burstCount = 7){
const layer = document.getElementById("fireworksLayer");
const palette = ["#ff5f9d", "#ffd166", "#00bbf9", "#80ed99", "#ff9bc8", "#c77dff", "#ffffff"];

for(let b = 0; b < burstCount; b++){
setTimeout(() => {
const cx = (14 + Math.random() * 72) * window.innerWidth / 100;
const cy = (16 + Math.random() * 52) * window.innerHeight / 100;
const sparks = isMobile ? 18 : 26;
const color = palette[b % palette.length];

for(let i = 0; i < sparks; i++){
const sp = document.createElement("span");
sp.className = "firework-spark";
const angle = (Math.PI * 2 / sparks) * i + (Math.random() * 0.25);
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

function syncMusicUI(){
const mBtn = document.getElementById("menuMusicBtn");
if(!music.paused){
if(mBtn) mBtn.innerHTML = "🔊 Müziği Durdur";
musicTag.classList.remove("hidden");
}else{
if(mBtn) mBtn.innerHTML = "🎵 Müziği Başlat";
musicTag.classList.add("hidden");
}
}

function toggleMusic(){
if(music.paused){
music.play().then(syncMusicUI).catch(() => {});
}else{
music.pause();
syncMusicUI();
}
}

function toggleRealEnvelope(){
const env = document.getElementById("realEnvelope");
const hint = document.getElementById("envHint");
const isOpen = env.classList.toggle("open");
hint.innerText = isOpen
? "💌 Kapatmak için tekrar zarfa dokunabilirsin"
: "👇 Sana özel mühürlü bir zarf var, açmak için tıkla!";

if(isOpen){
const rect = env.getBoundingClientRect();
spawnBurst(rect.left + rect.width / 2, rect.top + 40);
spawnConfetti(isMobile ? 12 : 22);
}
}

function toggleDream(el){
el.classList.toggle("checked");
const rect = el.getBoundingClientRect();
spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
}

function surprizAc(){
const el = document.getElementById("gizliMesaj");
el.style.display = "block";
spawnBurst(window.innerWidth / 2, window.innerHeight * 0.75);
spawnConfetti(isMobile ? 16 : 30);
}

function recordVisitAndWelcome(){
const el = document.getElementById("welcomeTitle");
const subEl = document.getElementById("welcomeSub");
const visitPill = document.getElementById("visitCounterPill");
const fullText = "Hoş Geldin Sevgilim ❤️";

const lastVisit = localStorage.getItem("sevgilimLastVisit");
const prevCount = Number(localStorage.getItem("sevgilimVisitCount") || 0);
const currentCount = prevCount + 1;
const nowText = new Date().toLocaleString("tr-TR", {
day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit"
});

localStorage.setItem("sevgilimLastVisit", nowText);
localStorage.setItem("sevgilimVisitCount", String(currentCount));

if(visitPill) visitPill.innerText = `✨ ${currentCount}. giriş`;
if(lastVisit) subEl.innerText = `✨ Her geldiğinde seni aynı sevgiyle karşılıyor · Önceki giriş: ${lastVisit}`;

el.innerText = "";
let i = 0;
const timer = setInterval(() => {
el.innerText = fullText.slice(0, i + 1);
i++;
if(i >= fullText.length) clearInterval(timer);
}, 75);
}

function checkPassword(){
const pass = document.getElementById("password").value;
const card = document.getElementById("loginCard");

if(pass === "031027"){
document.getElementById("loginScreen").style.display = "none";
document.getElementById("floatingLiveChatWidget").style.display = "block";
document.getElementById("content").classList.remove("hidden");
document.getElementById("catNav").classList.remove("hidden");
document.getElementById("menuToggleBtn").classList.remove("hidden");
music.play().then(syncMusicUI).catch(() => {});
handleScrollReveal();
recordVisitAndWelcome();
loadMood();
spawnShootingStar();
spawnConfetti(isMobile ? 14 : 25);
}else{
card.classList.remove("shake");
void card.offsetWidth;
card.classList.add("shake");
alert("Şifre yanlış ❤️");
}
}

const startDate = new Date("2026-03-27T17:54:00");
const milestones = [30, 60, 100, 150, 200, 250, 300, 365, 500, 730, 1000];

function updateMilestone(daysPassed){
const badge = document.getElementById("milestoneBadge");
if(!badge) return;
const nextTarget = milestones.find((m) => m > daysPassed);
const reached = [...milestones].reverse().find((m) => daysPassed >= m);
if(nextTarget){
const kalan = nextTarget - daysPassed;
const reachedText = reached ? `${reached}. gün geride kaldı · ` : "";
badge.innerText = `🏆 ${reachedText}Sıradaki hedef: ${nextTarget}. gün (${kalan} gün kaldı)`;
}else{
badge.innerText = `🏆 ${daysPassed}. günümüz kutlu olsun!`;
}
}

function getNextAnnualDate(monthIndex, day, hour = 0, minute = 0){
const now = new Date();
let year = now.getFullYear();
let target = new Date(year, monthIndex, day, hour, minute, 0);
if(target <= now) target = new Date(year + 1, monthIndex, day, hour, minute, 0);
return target;
}

function splitDiff(diffMs){
const safeDiff = Math.max(0, diffMs);
return {
days: Math.floor(safeDiff / (1000 * 60 * 60 * 24)),
hours: Math.floor((safeDiff / (1000 * 60 * 60)) % 24),
minutes: Math.floor((safeDiff / (1000 * 60)) % 60),
seconds: Math.floor((safeDiff / 1000) % 60)
};
}

function updateCounter(){
const now = new Date();
const rel = splitDiff(now - startDate);

document.getElementById("days").innerText = rel.days;
document.getElementById("hours").innerText = rel.hours;
document.getElementById("minutes").innerText = rel.minutes;

const secEl = document.getElementById("seconds");
secEl.innerText = rel.seconds;
secEl.classList.remove("tick-beat");
void secEl.offsetWidth;
secEl.classList.add("tick-beat");

updateMilestone(rel.days);

const nextMert = getNextAnnualDate(8, 10, 0, 0);
const mertDiff = splitDiff(nextMert - now);
document.getElementById("mertBdayDate").innerText = `10.09.2005 · Sıradaki: 10.09.${nextMert.getFullYear()}`;
document.getElementById("mertDays").innerText = mertDiff.days;
document.getElementById("mertHours").innerText = mertDiff.hours;
document.getElementById("mertMins").innerText = mertDiff.minutes;
document.getElementById("mertSecs").innerText = mertDiff.seconds;

const nextIlayda = getNextAnnualDate(6, 3, 0, 0);
const ilaydaDiff = splitDiff(nextIlayda - now);
document.getElementById("ilaydaBdayDate").innerText = `03.07.2006 · Sıradaki: 03.07.${nextIlayda.getFullYear()}`;
document.getElementById("ilaydaDays").innerText = ilaydaDiff.days;
document.getElementById("ilaydaHours").innerText = ilaydaDiff.hours;
document.getElementById("ilaydaMins").innerText = ilaydaDiff.minutes;
document.getElementById("ilaydaSecs").innerText = ilaydaDiff.seconds;

const nextAnniv = getNextAnnualDate(2, 27, 17, 54);
const annivDiff = splitDiff(nextAnniv - now);
document.getElementById("annivDateSub").innerText = `İlk gün: 27.03.2026 · Sıradaki: 27.03.${nextAnniv.getFullYear()}`;
document.getElementById("annivDays").innerText = annivDiff.days;
document.getElementById("annivHours").innerText = annivDiff.hours;
document.getElementById("annivMins").innerText = annivDiff.minutes;
document.getElementById("annivSecs").innerText = annivDiff.seconds;

const nextVal = getNextAnnualDate(1, 14, 0, 0);
const valDiff = splitDiff(nextVal - now);
document.getElementById("valentineDateSub").innerText = `Sıradaki: 14.02.${nextVal.getFullYear()}`;
document.getElementById("valDays").innerText = valDiff.days;
document.getElementById("valHours").innerText = valDiff.hours;
document.getElementById("valMins").innerText = valDiff.minutes;
document.getElementById("valSecs").innerText = valDiff.seconds;
}

updateCounter();
setInterval(updateCounter, 1000);

function spawnConfetti(count = 24){
const colors = ["#ff5f9d", "#ffd166", "#ff9bc8", "#80ed99", "#a0c4ff", "#ffffff"];
for(let i = 0; i < count; i++){
const piece = document.createElement("div");
piece.className = "confetti-piece";
piece.style.left = (Math.random() * 100) + "vw";
piece.style.background = colors[i % colors.length];
piece.style.animationDuration = (1.6 + Math.random() * 1.3) + "s";
piece.style.animationDelay = (Math.random() * 0.25) + "s";
document.body.appendChild(piece);
setTimeout(() => piece.remove(), 3100);
}
}

// OYUN & MODAL PENCERE YÖNETİMİ
let activeWindowType = null;

function hideAllGameBodies(){
document.getElementById("hockeyWindowBody").classList.add("hidden");
document.getElementById("triviaWindowBody").classList.add("hidden");
document.getElementById("hangmanWindowBody").classList.add("hidden");
document.getElementById("memoryWindowBody").classList.add("hidden");
document.getElementById("sosWindowBody").classList.add("hidden");
}

function openHockeyWindow(){
activeWindowType = "hockey";
document.getElementById("gameWindowTitle").innerText = "🏒 Buz Hokeyi";
hideAllGameBodies();
document.getElementById("hockeyWindowBody").classList.remove("hidden");
document.getElementById("gameWindowBackdrop").classList.remove("hidden");
document.getElementById("controlMenuDropdown").classList.add("hidden-menu");
resetHockeyGame();
}

function openTriviaWindow(){
activeWindowType = "trivia";
document.getElementById("gameWindowTitle").innerText = "🧠 Bilgi Yarışı";
hideAllGameBodies();
document.getElementById("triviaWindowBody").classList.remove("hidden");
document.getElementById("gameWindowBackdrop").classList.remove("hidden");
document.getElementById("controlMenuDropdown").classList.add("hidden-menu");
document.getElementById("triviaPoolSizeEl").innerText = ALL_TRIVIA_QUESTIONS.length;
hideTriviaWinnerBanner();
syncTriviaClock();
}

function openHangmanWindow(){
activeWindowType = "hangman";
document.getElementById("gameWindowTitle").innerText = "🪢 Adam Asmaca";
hideAllGameBodies();
document.getElementById("hangmanWindowBody").classList.remove("hidden");
document.getElementById("gameWindowBackdrop").classList.remove("hidden");
document.getElementById("controlMenuDropdown").classList.add("hidden-menu");
resetHangmanGame();
}

function openMemoryWindow(){
activeWindowType = "memory";
document.getElementById("gameWindowTitle").innerText = "🧩 Hafıza Kapışması";
hideAllGameBodies();
document.getElementById("memoryWindowBody").classList.remove("hidden");
document.getElementById("gameWindowBackdrop").classList.remove("hidden");
document.getElementById("controlMenuDropdown").classList.add("hidden-menu");
startMemoryGame();
}

function openSosWindow(){
activeWindowType = "sos";
document.getElementById("gameWindowTitle").innerText = "⭕ SOS Mega Strateji";
hideAllGameBodies();
document.getElementById("sosWindowBody").classList.remove("hidden");
document.getElementById("gameWindowBackdrop").classList.remove("hidden");
document.getElementById("controlMenuDropdown").classList.add("hidden-menu");
startSosGame();
}

function closeGameWindow(){
activeWindowType = null;
triviaRunning = false;
clearInterval(triviaTimer);
stopLiveTriviaPoll();
stopHockeyLiveSync();
stopHangmanLiveSync();
stopMemoryLiveSync();
stopSosLiveSync();
document.getElementById("gameWindowBackdrop").classList.add("hidden");
}

function handleBackdropClick(e){
if(e.target.id === "gameWindowBackdrop") closeGameWindow();
}

// BUZ HOKEYİ
const hkCanvas = document.getElementById("hockeyCanvas");
const hkCtx = hkCanvas ? hkCanvas.getContext("2d") : null;
const HK_W = 400;
const HK_H = 540;

let hockeyMode = "bot";
let botDiff = "medium";
const winTarget = 5;

let hkLiveSide = "blue";
let hkRoomCode = "";
let hkPollTimer = null;
let hkSyncTimer = null;
let hkCelebrated = false;

let hk = {
puckX: HK_W / 2,
puckY: HK_H / 2,
vx: 4.2,
vy: 5.0,
puckR: 12,
bottomX: HK_W / 2,
bottomY: HK_H - 68,
topX: HK_W / 2,
topY: 68,
malletR: 25,
scoreBottom: 0,
scoreTop: 0
};

const activePointers = new Map();

function hideHockeyWinnerBanner(){
const el = document.getElementById("hkWinnerBanner");
if(el){ el.classList.add("hidden"); el.innerHTML = ""; }
}

function showHockeyWinnerBanner(msg){
const el = document.getElementById("hkWinnerBanner");
if(!el) return;
el.innerHTML = msg;
el.classList.remove("hidden");
if(!hkCelebrated){
hkCelebrated = true;
triggerFireworks(8);
spawnConfetti(isMobile ? 18 : 30);
}
}

function stopHockeyLiveSync(){
if(hkPollTimer){ clearInterval(hkPollTimer); hkPollTimer = null; }
if(hkSyncTimer){ clearInterval(hkSyncTimer); hkSyncTimer = null; }
}

function hockeyRoomUrl(code){
const base = FIREBASE_DB_URL.replace(/\/+$/, "");
return `${base}/hockey_rooms/${encodeURIComponent(code)}.json`;
}

function selectHockeyLiveSide(side){
hkLiveSide = side;
document.getElementById("hkSideBlueBtn").classList.toggle("active-mode", side === "blue");
document.getElementById("hkSidePinkBtn").classList.toggle("active-mode", side === "pink");
}

function setHockeyMode(mode){
hockeyMode = mode;
hkCelebrated = false;
hideHockeyWinnerBanner();
document.getElementById("modeBotBtn").classList.toggle("active-mode", mode === "bot");
document.getElementById("mode2pBtn").classList.toggle("active-mode", mode === "2p");
document.getElementById("modeLiveBtn").classList.toggle("active-mode", mode === "live");
document.getElementById("botDiffRow").classList.toggle("hidden", mode !== "bot");
document.getElementById("hockeyLivePanel").classList.toggle("hidden", mode !== "live");

if(mode === "bot"){
stopHockeyLiveSync();
document.getElementById("hkLabelTop").innerHTML = `🤖 Bot: <b id="hkScoreTop">${hk.scoreTop}</b>`;
document.getElementById("hkLabelBottom").innerHTML = `💙 Sen: <b id="hkScoreBottom">${hk.scoreBottom}</b>`;
document.getElementById("hkGuideText").innerText = "👆 Sahada parmağını kaydırarak alttaki vurucuyu hareket ettir.";
}else if(mode === "2p"){
stopHockeyLiveSync();
document.getElementById("hkLabelTop").innerHTML = `💖 Oyuncu 2: <b id="hkScoreTop">${hk.scoreTop}</b>`;
document.getElementById("hkLabelBottom").innerHTML = `💙 Oyuncu 1: <b id="hkScoreBottom">${hk.scoreBottom}</b>`;
document.getElementById("hkGuideText").innerText = "👆 Alt yarıda 1. parmakla Mavi, üst yarıda 2. parmakla Pembe vurucuyu kaydır.";
}else{
document.getElementById("hkLabelTop").innerHTML = `💖 Pembe: <b id="hkScoreTop">${hk.scoreTop}</b>`;
document.getElementById("hkLabelBottom").innerHTML = `💙 Mavi: <b id="hkScoreBottom">${hk.scoreBottom}</b>`;
document.getElementById("hkGuideText").innerText = "📱 Oda kodunu gir, tarafını seç ve bağlan; parmağınla kendi vurucunu oynat.";
}
}

function setBotDifficulty(diff){
botDiff = diff;
document.getElementById("diffEasy").classList.toggle("active-mode", diff === "easy");
document.getElementById("diffMed").classList.toggle("active-mode", diff === "medium");
document.getElementById("diffHard").classList.toggle("active-mode", diff === "hard");
}

function resetHockeyGame(){
hkCelebrated = false;
hideHockeyWinnerBanner();
hk.scoreBottom = 0;
hk.scoreTop = 0;
hk.bottomX = HK_W / 2;
hk.bottomY = HK_H - 68;
hk.topX = HK_W / 2;
hk.topY = 68;
resetHockeyPuck(1);
updateHockeyScoreUI();

if(hockeyMode === "live" && hkRoomCode){
fetch(hockeyRoomUrl(hkRoomCode), {
method: "PATCH",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({
puckX: hk.puckX,
puckY: hk.puckY,
vx: hk.vx,
vy: hk.vy,
bottomX: hk.bottomX,
bottomY: hk.bottomY,
topX: hk.topX,
topY: hk.topY,
scoreBottom: 0,
scoreTop: 0,
updatedAt: Date.now()
})
}).catch(() => {});
}
}

function resetHockeyPuck(dirY){
hk.puckX = HK_W / 2;
hk.puckY = HK_H / 2;
hk.vx = (Math.random() > 0.5 ? 1 : -1) * 4.2;
hk.vy = dirY * 5.0;
}

function updateHockeyScoreUI(){
const botEl = document.getElementById("hkScoreBottom");
const topEl = document.getElementById("hkScoreTop");
if(botEl) botEl.innerText = hk.scoreBottom;
if(topEl) topEl.innerText = hk.scoreTop;

const st = document.getElementById("hkStatusBanner");
if(!st) return;
if(hk.scoreBottom >= winTarget){
st.innerText = "🏆 Mavi Kazandı!";
showHockeyWinnerBanner(`🎆 ŞAMPİYON: 💙 MAVİ (${hk.scoreBottom} - ${hk.scoreTop})! 🎆`);
}else if(hk.scoreTop >= winTarget){
const topTitle = hockeyMode === "bot" ? "🤖 BOT" : "💖 PEMBE";
st.innerText = `🏆 ${topTitle} Kazandı!`;
showHockeyWinnerBanner(`🎆 ŞAMPİYON: ${topTitle} (${hk.scoreTop} - ${hk.scoreBottom})! 🎆`);
}else{
st.innerText = `Hedef: ${winTarget} Gol`;
}
}

async function joinHockeyLiveRoom(){
const rawCode = (document.getElementById("hkRoomCodeInput").value || "").trim().replace(/[^a-zA-Z0-9_-]/g, "");
if(!rawCode){
document.getElementById("hkLiveStatusText").innerText = "Lütfen bir oda kodu yaz.";
return;
}
hkRoomCode = rawCode;
hkCelebrated = false;
hideHockeyWinnerBanner();
document.getElementById("hkLiveStatusText").innerText = "Odaya bağlanıyor...";

try{
const res = await fetch(hockeyRoomUrl(hkRoomCode));
let data = await res.json();
if(!data){
data = {
puckX: HK_W / 2,
puckY: HK_H / 2,
vx: 4.2,
vy: 5.0,
bottomX: HK_W / 2,
bottomY: HK_H - 68,
topX: HK_W / 2,
topY: 68,
scoreBottom: 0,
scoreTop: 0,
blueActive: hkLiveSide === "blue",
pinkActive: hkLiveSide === "pink",
updatedAt: Date.now()
};
await fetch(hockeyRoomUrl(hkRoomCode), {
method: "PUT",
headers: { "Content-Type": "application/json" },
body: JSON.stringify(data)
});
}else{
const patch = { updatedAt: Date.now() };
if(hkLiveSide === "blue") patch.blueActive = true;
if(hkLiveSide === "pink") patch.pinkActive = true;
await fetch(hockeyRoomUrl(hkRoomCode), {
method: "PATCH",
headers: { "Content-Type": "application/json" },
body: JSON.stringify(patch)
});
}

stopHockeyLiveSync();
await pollHockeyLiveRoom();
hkPollTimer = setInterval(pollHockeyLiveRoom, 180);
hkSyncTimer = setInterval(pushHockeyLiveState, 180);
}catch(_e){
document.getElementById("hkLiveStatusText").innerText = "Bağlantı hatası";
}
}

async function pushHockeyLiveState(){
if(!hkRoomCode || activeWindowType !== "hockey" || hockeyMode !== "live") return;
try{
if(hkLiveSide === "blue"){
await fetch(hockeyRoomUrl(hkRoomCode), {
method: "PATCH",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({
puckX: hk.puckX,
puckY: hk.puckY,
vx: hk.vx,
vy: hk.vy,
bottomX: hk.bottomX,
bottomY: hk.bottomY,
scoreBottom: hk.scoreBottom,
scoreTop: hk.scoreTop,
updatedAt: Date.now()
})
});
}else{
await fetch(hockeyRoomUrl(hkRoomCode), {
method: "PATCH",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({
topX: hk.topX,
topY: hk.topY,
updatedAt: Date.now()
})
});
}
}catch(_e){}
}

async function pollHockeyLiveRoom(){
if(!hkRoomCode || activeWindowType !== "hockey" || hockeyMode !== "live") return;
try{
const res = await fetch(hockeyRoomUrl(hkRoomCode));
const data = await res.json();
if(!data) return;

const ready = Boolean(data.blueActive) && Boolean(data.pinkActive);
document.getElementById("hkLiveStatusText").innerText = ready
? `Oda: ${hkRoomCode} · Canlı Bağlantı Aktif`
: `Oda: ${hkRoomCode} · Diğer telefon bekleniyor...`;

if(hkLiveSide === "blue"){
if(typeof data.topX === "number") hk.topX = data.topX;
if(typeof data.topY === "number") hk.topY = data.topY;
}else{
if(typeof data.puckX === "number") hk.puckX = data.puckX;
if(typeof data.puckY === "number") hk.puckY = data.puckY;
if(typeof data.vx === "number") hk.vx = data.vx;
if(typeof data.vy === "number") hk.vy = data.vy;
if(typeof data.bottomX === "number") hk.bottomX = data.bottomX;
if(typeof data.bottomY === "number") hk.bottomY = data.bottomY;
const prevB = hk.scoreBottom;
const prevT = hk.scoreTop;
hk.scoreBottom = Number(data.scoreBottom || 0);
hk.scoreTop = Number(data.scoreTop || 0);
if(hk.scoreBottom !== prevB || hk.scoreTop !== prevT) updateHockeyScoreUI();
}
}catch(_e){}
}

function moveMalletFromClientPoint(clientX, clientY){
if(!hkCanvas) return;
const rect = hkCanvas.getBoundingClientRect();
const x = ((clientX - rect.left) / rect.width) * HK_W;
const y = ((clientY - rect.top) / rect.height) * HK_H;

if(hockeyMode === "live"){
if(hkLiveSide === "pink"){
hk.topX = Math.max(hk.malletR + 14, Math.min(HK_W - hk.malletR - 14, x));
hk.topY = Math.max(hk.malletR + 18, Math.min(HK_H / 2 - hk.malletR - 8, y));
}else{
hk.bottomX = Math.max(hk.malletR + 14, Math.min(HK_W - hk.malletR - 14, x));
hk.bottomY = Math.max(HK_H / 2 + hk.malletR + 8, Math.min(HK_H - hk.malletR - 18, y));
}
return;
}

if(hockeyMode === "2p" && y < HK_H / 2){
hk.topX = Math.max(hk.malletR + 14, Math.min(HK_W - hk.malletR - 14, x));
hk.topY = Math.max(hk.malletR + 18, Math.min(HK_H / 2 - hk.malletR - 8, y));
}else{
hk.bottomX = Math.max(hk.malletR + 14, Math.min(HK_W - hk.malletR - 14, x));
hk.bottomY = Math.max(HK_H / 2 + hk.malletR + 8, Math.min(HK_H - hk.malletR - 18, y));
}
}

if(hkCanvas){
hkCanvas.addEventListener("pointerdown", (e) => {
hkCanvas.setPointerCapture(e.pointerId);
activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
moveMalletFromClientPoint(e.clientX, e.clientY);
});

hkCanvas.addEventListener("pointermove", (e) => {
if(!activePointers.has(e.pointerId)) return;
moveMalletFromClientPoint(e.clientX, e.clientY);
});

hkCanvas.addEventListener("pointerup", (e) => {
activePointers.delete(e.pointerId);
});

hkCanvas.addEventListener("pointercancel", (e) => {
activePointers.delete(e.pointerId);
});
}

function collideMallet(mx, my, pushDown){
const dx = hk.puckX - mx;
const dy = hk.puckY - my;
const dist = Math.hypot(dx, dy);
const minDist = hk.puckR + hk.malletR;
if(dist < minDist && dist > 0.001){
const nx = dx / dist;
const ny = dy / dist;
hk.puckX = mx + nx * (minDist + 1);
hk.puckY = my + ny * (minDist + 1);
const speed = Math.min(11.5, Math.hypot(hk.vx, hk.vy) + 0.35);
hk.vx = nx * speed;
hk.vy = pushDown ? Math.max(3.6, Math.abs(ny) * speed) : -Math.max(3.6, Math.abs(ny) * speed);
}
}

function stepHockeyLoop(){
if(activeWindowType === "hockey" && hkCtx){
if(hk.scoreBottom < winTarget && hk.scoreTop < winTarget){
const shouldSimulatePhysics = hockeyMode !== "live" || hkLiveSide === "blue";

if(hockeyMode === "bot"){
const botSpeed = botDiff === "easy" ? 3.2 : (botDiff === "hard" ? 6.6 : 4.8);
const desiredX = hk.puckY < HK_H * 0.65 ? hk.puckX : HK_W / 2;
const diffX = desiredX - hk.topX;
hk.topX += Math.sign(diffX) * Math.min(botSpeed, Math.abs(diffX));
hk.topX = Math.max(hk.malletR + 14, Math.min(HK_W - hk.malletR - 14, hk.topX));
const desiredY = hk.puckY < HK_H * 0.45 ? Math.max(58, Math.min(155, hk.puckY - 24)) : 68;
const diffY = desiredY - hk.topY;
hk.topY += Math.sign(diffY) * Math.min(botSpeed * 0.75, Math.abs(diffY));
}

if(shouldSimulatePhysics){
hk.puckX += hk.vx;
hk.puckY += hk.vy;

if(hk.puckX - hk.puckR < 14){
hk.puckX = 14 + hk.puckR;
hk.vx = Math.abs(hk.vx);
}else if(hk.puckX + hk.puckR > HK_W - 14){
hk.puckX = HK_W - 14 - hk.puckR;
hk.vx = -Math.abs(hk.vx);
}

collideMallet(hk.bottomX, hk.bottomY, false);
collideMallet(hk.topX, hk.topY, true);

const goalHalf = 66;
const inGoalMouth = Math.abs(hk.puckX - HK_W / 2) < goalHalf;

if(hk.puckY - hk.puckR < 14){
if(inGoalMouth){
hk.scoreBottom++;
updateHockeyScoreUI();
resetHockeyPuck(1);
}else{
hk.puckY = 14 + hk.puckR;
hk.vy = Math.abs(hk.vy);
}
}else if(hk.puckY + hk.puckR > HK_H - 14){
if(inGoalMouth){
hk.scoreTop++;
updateHockeyScoreUI();
resetHockeyPuck(-1);
}else{
hk.puckY = HK_H - 14 - hk.puckR;
hk.vy = -Math.abs(hk.vy);
}
}

hk.vx *= 0.996;
hk.vy *= 0.996;
}
}

hkCtx.clearRect(0, 0, HK_W, HK_H);

hkCtx.strokeStyle = "rgba(114, 239, 221, 0.25)";
hkCtx.lineWidth = 3;
hkCtx.strokeRect(14, 14, HK_W - 28, HK_H - 28);

hkCtx.beginPath();
hkCtx.moveTo(14, HK_H / 2);
hkCtx.lineTo(HK_W - 14, HK_H / 2);
hkCtx.stroke();

hkCtx.beginPath();
hkCtx.arc(HK_W / 2, HK_H / 2, 46, 0, Math.PI * 2);
hkCtx.stroke();

hkCtx.strokeStyle = "#ffd166";
hkCtx.lineWidth = 5;
hkCtx.beginPath();
hkCtx.moveTo(HK_W / 2 - 66, 14);
hkCtx.lineTo(HK_W / 2 + 66, 14);
hkCtx.moveTo(HK_W / 2 - 66, HK_H - 14);
hkCtx.lineTo(HK_W / 2 + 66, HK_H - 14);
hkCtx.stroke();

hkCtx.fillStyle = "#ff75a8";
hkCtx.beginPath();
hkCtx.arc(hk.topX, hk.topY, hk.malletR, 0, Math.PI * 2);
hkCtx.fill();

hkCtx.fillStyle = "#00bbf9";
hkCtx.beginPath();
hkCtx.arc(hk.bottomX, hk.bottomY, hk.malletR, 0, Math.PI * 2);
hkCtx.fill();

hkCtx.fillStyle = "#ffd166";
hkCtx.beginPath();
hkCtx.arc(hk.puckX, hk.puckY, hk.puckR, 0, Math.PI * 2);
hkCtx.fill();
}

requestAnimationFrame(stepHockeyLoop);
}
requestAnimationFrame(stepHockeyLoop);

// BİLGİ YARIŞI
const RAW_TRIVIA_BANK = [
  // COĞRAFYA
  ["Coğrafya", "Dünyanın en derin okyanus çukuru olan Mariana Çukuru hangi okyanusta yer alır?", ["Atlas Okyanusu", "Hint Okyanusu", "Büyük Okyanus (Pasifik)", "Arktik Okyanusu"], 2],
  ["Coğrafya", "Karasal iklimin en belirgin özellikleri arasında yer alan ve yıllık sıcaklık farkının en fazla olduğu bölgemiz hangisidir?", ["İç Anadolu", "Doğu Anadolu", "Güneydoğu Anadolu", "İç Ege"], 1],
  ["Coğrafya", "Hangi iki kıtayı birbirinden ayıran Ural Dağları, Rusya coğrafyasında doğal bir sınır oluşturur?", ["Asya - Avrupa", "Afrika - Asya", "Kuzey Amerika - Güney Amerika", "Avrupa - Afrika"], 0],
  ["Coğrafya", "Dünyanın en yüksek şelalesi olan Angel Şelalesi hangi ülkede yer alır?", ["Brezilya", "Venezuela", "Arjantin", "Kanada"], 1],
  ["Coğrafya", "Yüzölçümü bakımından dünyanın en küçük bağımsız devleti hangisidir?", ["Monako", "San Marino", "Vatikan", "Liechtenstein"], 2],
  ["Coğrafya", "Türkiye'nin en çok komşuya sahip olan şehri hangisidir?", ["Artvin", "Edirne", "Van", "Hakkari"], 1],
  ["Coğrafya", "Dünyanın en uzun nehirleri listesinde birinci sırada yer alan Nil Nehri hangi kıtadadır?", ["Asya", "Afrika", "Güney Amerika", "Kuzey Amerika"], 1],
  ["Coğrafya", "Brezilya'nın başkenti hangi şehirdir?", ["Rio de Janeiro", "Sao Paulo", "Brasilia", "Salvador"], 2],
  ["Coğrafya", "Dünyanın en büyük çölü olan Sahra Çölü hangi kıtada yer alır?", ["Asya", "Afrika", "Avustralya", "Güney Amerika"], 1],
  ["Coğrafya", "İtalya'nın başkenti Roma'nın içinde yer alan bağımsız şehir devlet hangisidir?", ["San Marino", "Vatikan", "Malta", "Monako"], 1],
  ["Coğrafya", "Türkiye'nin en büyük yüz ölçümüne sahip ili hangisidir?", ["Ankara", "Sivas", "Konya", "Erzurum"], 2],
  ["Coğrafya", "Japonya'nın başkenti Tokyo hangi ada üzerinde yer alır?", ["Honshu", "Hokkaido", "Kyushu", "Shikoku"], 0],
  ["Coğrafya", "Avustralya'nın başkenti Sydney mi yoksa Canberra mı?", ["Sydney", "Melbourne", "Canberra", "Brisbane"], 2],
  ["Coğrafya", "Mısır'ın başkenti Kahri hangi nehrin kıyısında kurulmuştur?", ["Amazon", "Fırat", "Nil", "Dicle"], 2],
  ["Coğrafya", "Hangi ülkenin bayrağında akçaağaç yaprağı bulunur?", ["ABD", "Kanada", "İsveç", "Norveç"], 1],

  // TARİH
  ["Tarih", "Osmanlı İmparatorluğu'nun kuruluş dönemi başkenti olan ve Bursa'dan önceki ilk idari merkezi hangisidir?", ["İznik", "Söğüt / Bilecik", "Edirne", "İstanbul"], 1],
  ["Tarih", "Fransız İhtilali hangi yıl gerçekleşmiştir?", ["1683", "1789", "1848", "1914"], 1],
  ["Tarih", "İstanbul hangi yıl feth edilmiştir?", ["1453", "1402", "1516", "1299"], 0],
  ["Tarih", "Türkiye Cumhuriyeti'nin ilk başbakanı kimdir?", ["İsmet İnönü", "Fevzi Çakmak", "Kazım Karabekir", "Celal Bayar"], 0],
  ["Tarih", "İkinci Dünya Savaşı hangi yıllar arasında gerçekleşmiştir?", ["1914-1918", "1939-1945", "1929-1933", "1950-1953"], 1],
  ["Tarih", "Mısır piramitlerini inşa eden antik uygarlık hangisidir?", ["Romalılar", "Yunanlar", "Antik Mısırlılar", "Persler"], 2],
  ["Tarih", "Anadolu'da kurulan ilk Türk beyliklerinden olan Saltuklular hangi ilimizde kurulmuştur?", ["Erzurum", "Sivas", "İzmir", "Trabzon"], 0],
  ["Tarih", "Cumhuriyet kaç yılında ilan edilmiştir?", ["1920", "1922", "1923", "1924"], 2],
  ["Tarih", "İlk çağda yazıyı icat eden medeniyet hangisidir?", ["Sümerler", "Hititler", "Lidyalılar", "Frigler"], 0],
  ["Tarih", "Parayı ilk defa ticaret amacıyla kullanan uygarlık hangisidir?", ["Lidyalılar", "İyonlar", "Urartular", "Sümerler"], 0],
  ["Tarih", "Mustafa Kemal Atatürk'e 'Gazi' unvanı hangi savaştan sonra verilmiştir?", ["Çanakkale Savaşı", "Sakarya Meydan Muharebesi", "Büyük Taarruz", "I. İnönü Savaşı"], 1],
  ["Tarih", "Roma İmparatorluğu'nu Doğu ve Batı olarak ikiye ayıran imparator kimdir?", ["Jil Sezar", "I. Theodosius", "Augustus", "Neron"], 1],
  ["Tarih", "Malazgirt Savaşı hangi yıl yapılmıştır?", ["1071", "1176", "1243", "1453"], 0],
  ["Tarih", "Lale Devri'nin padişahı kimdir?", ["III. Ahmed", "IV. Murad", "Kanuni Sultan Süleyman", "II. Mahmud"], 0],
  ["Tarih", "Birinci Dünya Savaşı'nı bitiren anlaşma hangisidir?", ["Lozan Anlaşması", "Versay Antlaşması", "Sevr Antlaşması", "Paris Antlaşması"], 1],

  // BİLİF & TEKNOLOJİ
  ["Bilim", "Genetik kodun temel yapı taşı olan DNA'nın ikili sarmal yapısını 1953 yılında çözen bilim insanları kimlerdir?", ["Albert Einstein ve Max Planck", "James Watson ve Francis Crick", "Marie Curie ve Pierre Curie", "Charles Darwin ve Alfred Wallace"], 1],
  ["Bilim", "Radyaktiviteyi keşfeden ve Nobel Ödülü kazanan ilk kadın bilim insanı kimdir?", ["Rosalind Franklin", "Ada Lovelace", "Marie Curie", "Lise Meitner"], 2],
  ["Bilim", "Güneş sistemindeki en büyük gezegen hangisidir?", ["Satürn", "Jüpiter", "Mars", "Neptün"], 1],
  ["Bilim", "Suyun kimyasal formülü nedir?", ["CO2", "H2O", "NaCl", "O2"], 1],
  ["Bilim", "Işığın boşluktaki hızı yaklaşık olarak saniyede kaç kilometredir?", ["300.000", "150.000", "1.000.000", "30.000"], 0],
  ["Bilim", "İnsan vücudundaki en büyük organ hangisidir?", ["Karaciğer", "Kalp", "Deri (Cilt)", "Akciğer"], 2],
  ["Bilim", "Telefonu icat eden mucit kimdir?", ["Thomas Edison", "Nikola Tesla", "Alexander Graham Bell", "Guglielmo Marconi"], 2],
  ["Bilim", "Düşen elmayı gözlemleyerek yer çekimi kanununu bulan fizikçi kimdir?", ["Isaac Newton", "Galileo Galilei", "Albert Einstein", "Nikola Tesla"], 0],
  ["Bilim", "Hangi kan grubu bütün kan gruplarına kan verebilir (genel verici olarak bilinir)?", ["0 (Sıfır)", "A", "B", "AB"], 0],
  ["Bilim", "Hangi elementin simgesi 'Fe'dir?", ["Fosfor", "Demir", "Flor", "Fermiyum"], 1],
  ["Bilim", "Kırmızı gezegen olarak bilinen gezegen hangisidir?", ["Venüs", "Jüpiter", "Mars", "Satürn"], 2],
  ["Bilim", "Atmosferin en alt katmanı ve hava olaylarının görüldüğü katman hangisidir?", ["Stratosfer", "Troposfer", "Mezosfer", "İyonosfer"], 1],
  ["Bilim", "Periyodik tablonun ilk elementi olan hafif gaz hangisidir?", ["Helyum", "Hidrojen", "Oksijen", "Azot"], 1],
  ["Bilim", "Yapay zeka çalışmalarında çığır açan 'Turing Testi'ni geliştiren matematikçi kimdir?", ["Alan Turing", "Stephen Hawking", "John von Neumann", "Blaise Pascal"], 0],
  ["Bilim", "Mikroskopla hücreyi ilk kez gözlemleyen ve 'hücre' adını veren bilim insanı kimdir?", ["Robert Hooke", "Antonie van Leeuwenhoek", "Louis Pasteur", "Gregor Mendel"], 0],

  // SANAT & EDEBİYAT
  ["Sanat", "Mona Lisa tablosunun dünyaca ünlü ressamı kimdir?", ["Vincent van Gogh", "Leonardo da Vinci", "Pablo Picasso", "Claude Monet"], 1],
  ["Sanat", "İstiklal Marşı'mızın şairi kimdir?", ["Mehmet Akif Ersoy", "Orhan Veli", "Nazım Hikmet", "Ahmet Hamdi Tanpınar"], 0],
  ["Sanat", "Çalıkuşu romanının yazarı kimdir?", ["Reşat Nuri Güntekin", "Halide Edip Adıvar", "Yaşar Kemal", "Peyami Safa"], 0],
  ["Sanat", "Yıldızlı Gece tablosuyla tanınan Hollandalı ressam kimdir?", ["Rembrandt", "Vincent van Gogh", "Johannes Vermeer", "Edvard Munch"], 1],
  ["Sanat", "Nutuk adlı eserin yazarı kimdir?", ["İsmet İnönü", "Mustafa Kemal Atatürk", "Kazım Karabekir", "Halil İnalcık"], 1],
  ["Sanat", "Dünyaca ünlü Hamlet tiyatro oyununun yazarı kimdir?", ["William Shakespeare", "Victor Hugo", "Dostoyevski", "Tolstoy"], 0],
  ["Sanat", "Kaplumbağa Terbiyecisi tablosunun ünlü Türk ressamı kimdir?", ["Osman Hamdi Bey", "Şeker Ahmed Paşa", "İbrahim Çallı", "Hoca Ali Rıza"], 0],
  ["Sanat", "Sefiller romanının yazarı kimdir?", ["Honoré de Balzac", "Victor Hugo", "Alexandre Dumas", "Albert Camus"], 1],
  ["Sanat", "Nobel Edebiyat Ödülü'nü kazanan ilk Türk yazar kimdir?", ["Yaşar Kemal", "Orhan Pamuk", "Aziz Nesin", "Ahmet Ümit"], 1],
  ["Sanat", "Kürk Mantout Madonna kitabının yazarı kimdir?", ["Sabahattin Ali", "Orhan Kemal", "Yakup Kadri", "Refik Halit Karay"], 0],

  // SİNEMA & DİZİ & KÜLTÜR
  ["Kültür", "Yüzüklerin Efendisi serisinde Tek Yüzük'ü yok etmek için yola çıkan kahraman hobbit kimdir?", ["Bilbo Baggins", "Frodo Baggins", "Samwise Gamgee", "Gandalf"], 1],
  ["Kültür", "Harry Potter serisinde büyücülük okulunun adı nedir?", ["Hogwarts", "Beauxbatons", "Durmstrang", "Ilvermorny"], 0],
  ["Kültür", "Oscar Ödülleri'ni veren kurum hangi ülkededir?", ["İngiltere", "Fransa", "Amerika Birleşik Devletleri", "İtalya"], 2],
  ["Kültür", "Matrix filminde Neo karakterine kırmızı hapı sunan bilge karakter kimdir?", ["Trinity", "Morpheus", "Cypher", "Agent Smith"], 1],
  ["Kültür", "Game of Thrones dizisindeki meşhur slogan 'Winter is Coming' hangi hanenin sözüdür?", ["Lannister", "Stark", "Targaryen", "Baratheon"], 1],
  ["Kültür", "Yıldız Savaşları (Star Wars) evreninde Jedi'ların kullandığı enerji kılıcının adı nedir?", ["Laser Blade", "Lightsaber", "Plasma Sword", "Energy Dagger"], 1],
  ["Kültür", "Marvel evreninde 'Demir Adam' (Iron Man) karakterinin gerçek adı nedir?", ["Steve Rogers", "Bruce Banner", "Tony Stark", "Peter Parker"], 2],
  ["Kültür", "Sherlock Holmes'un dedektiflik yaptığı ve dedektiflik ofisinin bulunduğu ünlü Londra sokağı hangisidir?", ["Baker Street", "Abbey Road", "Downing Street", "Wall Street"], 0],
  ["Kültür", "Animasyon devi stüdyo Ghibli'nin kurucularından olan ve 'Ruhların Kaçışı' filmiyle Oscar alan yönetmen kimdir?", ["Hayao Miyazaki", "Makoto Shinkai", "Satoshi Kon", "Mamoru Hosoda"], 0],
  ["Kültür", "Türk sinemasının unutulmaz karakteri İnek Şaban'ı canlandıran efsane oyuncu kimdir?", ["Şener Şen", "Kemal Sunal", "İlyas Salman", "Tarık Akan"], 1],

  // SPOR
  ["Spor", "Futbolda bir takım sahada aynı anda en fazla kaç oyuncu bulundurabilir?", ["9", "10", "11", "12"], 2],
  ["Spor", "Modern Olimpiyat Oyunları'nın ilk kez düzenlendiği şehir hangisidir?", ["Paris", "Atina", "Roma", "Londra"], 1],
  ["Spor", "NBA tarihinde 'Kral' lakabıyla bilinen ve tüm zamanların en çok sayı atan basketbolcularından biri olan yıldız kimdir?", ["Michael Jordan", "Kobe Bryant", "LeBron James", "Stephen Curry"], 2],
  ["Spor", "Tenis turnuvalarından biri olan Wimbledon hangi ülkede düzenlenmektedir?", ["Fransa", "ABD", "İngiltere", "Avustralya"], 2],
  ["Spor", "Basketbolda serbest atış (faul atışı) kaç puan değerindedir?", ["1", "2", "3", "4"], 0],
  ["Spor", "Dünya Kupası'nı en çok kazanan futbol milli takımı hangisidir?", ["Almanya", "Arjantin", "Brezilya", "İtalya"], 2],
  ["Spor", "Voleybolda bir takımın sahasında topa en fazla kaç kez dokunma hakkı vardır?", ["2", "3", "4", "5"], 1],
  ["Spor", "Milli atletimiz Naim Süleymanoğlu hangi branşta dünya ve olimpiyat rekorları kırmıştır?", ["Halter", "Atletizm", "Güreş", "Boks"], 0],
  ["Spor", "Formula 1 yarışlarında en çok dünya şampiyonluğu kazanan pilotlardan biri olan İngiliz efsane kimdir?", ["Max Verstappen", "Lewis Hamilton", "Michael Schumacher", "Ayrton Senna"], 1],
  ["Spor", "Satranç oyununda başlangıçta her oyuncunun kaç piyonu bulunur?", ["6", "8", "10", "16"], 1],

  // GENEL KÜLTÜR & MÜZİK
  ["Müzik", "Dörtlü müzik grubu The Beatles hangi ülkenin şehrinden çıkmıştır?", ["ABD", "İngiltere", "İsveç", "Kanada"], 1],
  ["Müzik", "Piyanonun kaç tane tuşu vardır?", ["72", "82", "88", "96"], 2],
  ["Müzik", "Türk halk müziğinin efsanevi ismi ve bağlama üstadı 'Neşet Ertaş' hangi yörenin sanatçısıdır?", ["Kırşehir", "Sivas", "Erzurum", "Trabzon"], 0],
  ["Müzik", "Klasik batı müziği dâhisi Beethoven kulakları sağır olmasına rağmen hangi ünlü senfoniyi bestelemiştir?", ["3. Senfoni", "5. Senfoni", "9. Senfoni", "7. Senfoni"], 2],
  ["Genel", "Güneş Sistemi'ndeki halkalarıyla ünlü en büyük ikinci gezegen hangisidir?", ["Jüpiter", "Satürn", "Uranüs", "Neptün"], 1],
  ["Genel", "Türk alfabesinde kaç harf bulunmaktadır?", ["26", "28", "29", "31"], 2],
  ["Genel", "İnsan vücudunda kaç tane temel duyu organı vardır?", ["4", "5", "6", "7"], 1],
  ["Genel", "Hangi ay 28 veya 29 gün çeken tek aydır?", ["Ocak", "Şubat", "Mart", "Nisan"], 1],
  ["Genel", "Türkiye'nin resmi para birimi nedir?", ["Dolar", "Euro", "Türk Lirası", "Sterlin"], 2],
  ["Genel", "Hangi hayvanlar memeliler sınıfında yer almasına rağmen uçabilen tek canlıdır?", ["Kuşlar", "Yarasa", "Uçan Balık", "Kelebek"], 1],
  ["Genel", "Dünya'nın uydusu olan gök cismi hangisidir?", ["Güneş", "Ay", "Mars", "Yıldız"], 1],
  ["Genel", "Türkiye'nin başkenti neresidir?", ["İstanbul", "İzmir", "Ankara", "Bursa"], 2],
  ["Genel", "Hangi renk kırmızı ve mavinin karışımından elde edilir?", ["Yeşil", "Mor", "Turuncu", "Sarı"], 1],
  ["Genel", "Bir yılda kaç mevsim vardır?", ["2", "3", "4", "6"], 2],
  ["Genel", "Yarım kilo kaç gramdır?", ["250", "500", "750", "1000"], 1]
];

const ALL_TRIVIA_QUESTIONS = RAW_TRIVIA_BANK.map(([cat, q, opts, ans]) => ({ cat, q, opts, ans }));

let triviaMode = "solo";
let triviaTimer = null;
let triviaTimeLeft = 120;
let triviaCorrect = 0;
let triviaRunning = false;
let triviaDeck = [];
let triviaIdx = 0;

let liveSide = "blue";
let liveRoomCode = "";
let livePollTimer = null;
let liveFinishedCelebrated = false;

function hideTriviaWinnerBanner(){
const banner = document.getElementById("triviaWinnerBanner");
if(banner){ banner.classList.add("hidden"); banner.innerHTML = ""; }
}

function showTriviaWinnerBanner(htmlText){
const banner = document.getElementById("triviaWinnerBanner");
if(!banner) return;
banner.innerHTML = htmlText;
banner.classList.remove("hidden");
triggerFireworks(8);
spawnConfetti(isMobile ? 18 : 32);
}

function setTriviaMode(mode){
triviaMode = mode;
liveFinishedCelebrated = false;
hideTriviaWinnerBanner();
document.getElementById("triviaSoloBtn").classList.toggle("active-mode", mode === "solo");
document.getElementById("triviaLiveBtn").classList.toggle("active-mode", mode === "live");
document.getElementById("triviaSoloPanel").classList.toggle("hidden", mode !== "solo");
document.getElementById("triviaLivePanel").classList.toggle("hidden", mode !== "live");
document.getElementById("triviaStartBtn").classList.toggle("hidden", mode !== "solo");

clearInterval(triviaTimer);
triviaRunning = false;
if(mode === "solo"){
stopLiveTriviaPoll();
syncTriviaClock();
document.getElementById("triviaQuestionEl").innerText = '"Yarışı Başlat" butonuna basınca sorular karıştırılarak gelir!';
document.getElementById("triviaOptsEl").innerHTML = "";
}else{
const sec = Number(document.getElementById("liveDurationSelect").value || 90);
document.getElementById("liveClockEl").innerText = `⏱️ ${formatClock(sec)}`;
document.getElementById("triviaQuestionEl").innerText = "Oda kodunu ve süreyi seç, tarafını belirle ve 'Odaya Bağlan' butonuna bas.";
document.getElementById("triviaOptsEl").innerHTML = "";
}
}

function selectLiveSide(side){
liveSide = side;
document.getElementById("liveSideBlueBtn").classList.toggle("active-mode", side === "blue");
document.getElementById("liveSidePinkBtn").classList.toggle("active-mode", side === "pink");
}

function stopLiveTriviaPoll(){
if(livePollTimer){
clearInterval(livePollTimer);
livePollTimer = null;
}
}

function liveRoomUrl(code){
const base = FIREBASE_DB_URL.replace(/\/+$/, "");
return `${base}/trivia_rooms/${encodeURIComponent(code)}.json`;
}

function computeRemainingLiveSec(data){
if(!data || !data.startedAt || !data.durationSec) return Number(document.getElementById("liveDurationSelect").value || 90);
const elapsed = Math.floor((Date.now() - Number(data.startedAt)) / 1000);
return Math.max(0, Number(data.durationSec) - elapsed);
}

async function joinTriviaLiveRoom(){
const rawCode = (document.getElementById("liveRoomCodeInput").value || "").trim().replace(/[^a-zA-Z0-9_-]/g, "");
if(!rawCode){
document.getElementById("triviaFbEl").style.color = "#ff9bc8";
document.getElementById("triviaFbEl").innerText = "Lütfen bir oda kodu yaz.";
return;
}
liveRoomCode = rawCode;
liveFinishedCelebrated = false;
hideTriviaWinnerBanner();
document.getElementById("liveWaitBadge").innerText = "Bağlanıyor...";
const chosenSec = Number(document.getElementById("liveDurationSelect").value || 90);

try{
const res = await fetch(liveRoomUrl(liveRoomCode));
let data = await res.json();
if(!data){
const qIndex = Math.floor(Math.random() * ALL_TRIVIA_QUESTIONS.length);
data = {
qIndex,
round: 1,
blueScore: 0,
pinkScore: 0,
blueActive: liveSide === "blue",
pinkActive: liveSide === "pink",
durationSec: chosenSec,
startedAt: Date.now(),
updatedAt: Date.now()
};
await fetch(liveRoomUrl(liveRoomCode), {
method: "PUT",
headers: { "Content-Type": "application/json" },
body: JSON.stringify(data)
});
}else{
const patch = { updatedAt: Date.now() };
if(liveSide === "blue") patch.blueActive = true;
if(liveSide === "pink") patch.pinkActive = true;
if(!data.startedAt || computeRemainingLiveSec(data) <= 0){
patch.durationSec = chosenSec;
patch.startedAt = Date.now();
patch.blueScore = 0;
patch.pinkScore = 0;
patch.round = 1;
}
await fetch(liveRoomUrl(liveRoomCode), {
method: "PATCH",
headers: { "Content-Type": "application/json" },
body: JSON.stringify(patch)
});
}
stopLiveTriviaPoll();
await pollLiveTriviaRoom();
livePollTimer = setInterval(pollLiveTriviaRoom, 1000);
}catch(_e){
document.getElementById("liveWaitBadge").innerText = "Bağlantı hatası";
document.getElementById("triviaFbEl").style.color = "#ff9bc8";
document.getElementById("triviaFbEl").innerText = "Veritabanına bağlanılamadı.";
}
}

async function restartTriviaLiveRoom(){
if(!liveRoomCode){
document.getElementById("triviaFbEl").style.color = "#ff9bc8";
document.getElementById("triviaFbEl").innerText = "Önce bir odaya bağlan.";
return;
}
const chosenSec = Number(document.getElementById("liveDurationSelect").value || 90);
liveFinishedCelebrated = false;
hideTriviaWinnerBanner();
await fetch(liveRoomUrl(liveRoomCode), {
method: "PATCH",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({
durationSec: chosenSec,
startedAt: Date.now(),
blueScore: 0,
pinkScore: 0,
round: 1,
qIndex: Math.floor(Math.random() * ALL_TRIVIA_QUESTIONS.length),
updatedAt: Date.now()
})
});
pollLiveTriviaRoom();
}

function renderLiveOutcome(blueScore, pinkScore){
const box = document.getElementById("triviaOptsEl");
if(!box) return;
box.innerHTML = "";
document.getElementById("triviaQuestionEl").innerText = "⏱️ Süre Doldu! Yarışma Tamamlandı!";

let winnerText = "";
if(blueScore > pinkScore){
winnerText = `🎆 ŞAMPİYON: 💙 MAVİ (MERT) — ${blueScore} Doğru vs ${pinkScore} Doğru! 🎆`;
}else if(pinkScore > blueScore){
winnerText = `🎆 ŞAMPİYON: 💖 PEMBE (İLAYDA) — ${pinkScore} Doğru vs ${blueScore} Doğru! 🎆`;
}else{
winnerText = `🎆 BERABERE! 💙 Mavi: ${blueScore} · 💖 Pembe: ${pinkScore} 🎆`;
}

const banner = document.getElementById("triviaWinnerBanner");
if(banner){
banner.innerHTML = winnerText;
banner.classList.remove("hidden");
}

if(!liveFinishedCelebrated){
liveFinishedCelebrated = true;
triggerFireworks(9);
spawnConfetti(isMobile ? 20 : 34);
}
}

async function pollLiveTriviaRoom(){
if(!liveRoomCode || activeWindowType !== "trivia" || triviaMode !== "live") return;
try{
const res = await fetch(liveRoomUrl(liveRoomCode));
const data = await res.json();
if(!data) return;

const blueScore = Number(data.blueScore || 0);
const pinkScore = Number(data.pinkScore || 0);
document.getElementById("liveBlueScoreEl").innerText = blueScore;
document.getElementById("livePinkScoreEl").innerText = pinkScore;

const remSec = computeRemainingLiveSec(data);
document.getElementById("liveClockEl").innerText = `⏱️ ${formatClock(remSec)}`;

const bothReady = Boolean(data.blueActive) && Boolean(data.pinkActive);
document.getElementById("liveWaitBadge").innerText = bothReady
? `Oda: ${liveRoomCode} · Canlı`
: `Oda: ${liveRoomCode} · Rakip bekleniyor...`;

if(remSec <= 0){
renderLiveOutcome(blueScore, pinkScore);
return;
}

hideTriviaWinnerBanner();
const qItem = ALL_TRIVIA_QUESTIONS[(data.qIndex || 0) % ALL_TRIVIA_QUESTIONS.length];
document.getElementById("triviaCatBadge").innerText = `${qItem.cat} · Tur ${data.round || 1}`;
document.getElementById("triviaQuestionEl").innerText = qItem.q;

const box = document.getElementById("triviaOptsEl");
box.innerHTML = "";
qItem.opts.forEach((optText, idx) => {
const btn = document.createElement("button");
btn.type = "button";
btn.className = "quiz-opt trivia-opt-btn";
btn.innerText = optText;
btn.onclick = () => handleLiveAnswer(idx, qItem.ans, data);
box.appendChild(btn);
});
}catch(_e){}
}

async function handleLiveAnswer(chosenIdx, correctIdx, currentData){
if(!liveRoomCode) return;
if(computeRemainingLiveSec(currentData) <= 0) return;
const fb = document.getElementById("triviaFbEl");
const nextQIndex = ((currentData.qIndex || 0) + 1) % ALL_TRIVIA_QUESTIONS.length;
const nextRound = (currentData.round || 1) + 1;
const blueScore = (currentData.blueScore || 0) + (chosenIdx === correctIdx && liveSide === "blue" ? 1 : 0);
const pinkScore = (currentData.pinkScore || 0) + (chosenIdx === correctIdx && liveSide === "pink" ? 1 : 0);

if(chosenIdx === correctIdx){
fb.style.color = "#80ed99";
fb.innerText = "Doğru! Puan eklendi ✅";
}else{
fb.style.color = "#ff9bc8";
fb.innerText = `Yanlış! Doğru cevap: ${ALL_TRIVIA_QUESTIONS[(currentData.qIndex || 0) % ALL_TRIVIA_QUESTIONS.length].opts[correctIdx]}`;
}

await fetch(liveRoomUrl(liveRoomCode), {
method: "PATCH",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({
qIndex: nextQIndex,
round: nextRound,
blueScore,
pinkScore,
updatedAt: Date.now()
})
});
pollLiveTriviaRoom();
}

function syncTriviaClock(){
if(!triviaRunning){
triviaTimeLeft = Number(document.getElementById("triviaSecSelect").value || 120);
document.getElementById("triviaClockEl").innerText = `⏱️ ${formatClock(triviaTimeLeft)}`;
}
}

function shuffleTriviaDeck(){
const copy = ALL_TRIVIA_QUESTIONS.map((item) => ({
cat: item.cat,
q: item.q,
opts: [...item.opts],
ans: item.ans
}));
for(let i = copy.length - 1; i > 0; i--){
const j = Math.floor(Math.random() * (i + 1));
[copy[i], copy[j]] = [copy[j], copy[i]];
}
return copy;
}

function startTriviaRace(){
clearInterval(triviaTimer);
triviaRunning = true;
hideTriviaWinnerBanner();
triviaTimeLeft = Number(document.getElementById("triviaSecSelect").value || 120);
triviaCorrect = 0;
triviaDeck = shuffleTriviaDeck();
triviaIdx = 0;

document.getElementById("triviaScoreEl").innerText = "0";
document.getElementById("triviaClockEl").innerText = `⏱️ ${formatClock(triviaTimeLeft)}`;
document.getElementById("triviaFbEl").innerText = "";
renderTriviaItem();

triviaTimer = setInterval(() => {
triviaTimeLeft--;
document.getElementById("triviaClockEl").innerText = `⏱️ ${formatClock(triviaTimeLeft)}`;
if(triviaTimeLeft <= 0){
clearInterval(triviaTimer);
triviaRunning = false;
document.getElementById("triviaOptsEl").innerHTML = "";
document.getElementById("triviaQuestionEl").innerText = "⏱️ Süre Doldu!";
showTriviaWinnerBanner(`🎆 EN ÇOK YAPAN: ${triviaCorrect} DOĞRU CEVAP İLE SEN! 🎆`);
}
}, 1000);
}

function renderTriviaItem(){
if(!triviaRunning) return;
if(triviaIdx >= triviaDeck.length){
triviaDeck = shuffleTriviaDeck();
triviaIdx = 0;
}
const item = triviaDeck[triviaIdx];
document.getElementById("triviaCatBadge").innerText = `${item.cat} · Soru ${triviaIdx + 1}`;
document.getElementById("triviaQuestionEl").innerText = item.q;

const box = document.getElementById("triviaOptsEl");
box.innerHTML = "";

item.opts.forEach((optText, idx) => {
const btn = document.createElement("button");
btn.type = "button";
btn.className = "quiz-opt trivia-opt-btn";
btn.innerText = optText;
btn.onclick = () => {
if(!triviaRunning) return;
const fb = document.getElementById("triviaFbEl");
if(idx === item.ans){
triviaCorrect++;
document.getElementById("triviaScoreEl").innerText = triviaCorrect;
fb.style.color = "#80ed99";
fb.innerText = "Doğru! ✅";
}else{
fb.style.color = "#ff9bc8";
fb.innerText = `Yanlış! Cevap: ${item.opts[item.ans]}`;
}
triviaIdx++;
renderTriviaItem();
};
box.appendChild(btn);
});
}

// ADAM ASMACA
const HANGMAN_WORDS_BANK = [
{cat: "city", word: "İSTANBUL", hint: "Türkiye'nin ve boğazın en büyük şehri"},
{cat: "city", word: "ANKARA", hint: "Türkiye'nin başkenti"},
{cat: "nature", word: "KEDİ", hint: "Evimizin tatlı mırıldanan minnoşu"},
{cat: "sci", word: "ASTRONOT", hint: "Uzaya seyahat eden cesur bilim insanı"},
{cat: "life", word: "KAHVE", hint: "Güne başlarken veya sohbet ederken vazgeçilmez içecek"}
];

let hmCategory = "all";
let hmMode = "solo";
let hmCurrentWordObj = null;
let hmGuessedLetters = new Set();
let hmLives = 6;
let hmScore = 0;
let hmLiveSide = "blue";
let hmRoomCode = "";
let hmPollTimer = null;
let hmCelebrated = false;

function setHangmanMode(mode){
hmMode = mode;
hmCelebrated = false;
document.getElementById("hmModeSoloBtn").classList.toggle("active-mode", mode === "solo");
document.getElementById("hmModeLiveBtn").classList.toggle("active-mode", mode === "live");
document.getElementById("hangmanLivePanel").classList.toggle("hidden", mode !== "live");
if(mode === "solo"){
stopHangmanLiveSync();
resetHangmanGame();
}
}

function setHangmanCategory(cat){
hmCategory = cat;
document.getElementById("hmCatAll").classList.toggle("active-mode", cat === "all");
document.getElementById("hmCatCity").classList.toggle("active-mode", cat === "city");
document.getElementById("hmCatNature").classList.toggle("active-mode", cat === "nature");
document.getElementById("hmCatSci").classList.toggle("active-mode", cat === "sci");
document.getElementById("hmCatLife").classList.toggle("active-mode", cat === "life");
resetHangmanGame();
}

function selectHangmanLiveSide(side){
hmLiveSide = side;
document.getElementById("hmSideBlueBtn").classList.toggle("active-mode", side === "blue");
document.getElementById("hmSidePinkBtn").classList.toggle("active-mode", side === "pink");
}

function stopHangmanLiveSync(){
if(hmPollTimer){ clearInterval(hmPollTimer); hmPollTimer = null; }
}

function hangmanRoomUrl(code){
const base = FIREBASE_DB_URL.replace(/\/+$/, "");
return `${base}/hangman_rooms/${encodeURIComponent(code)}.json`;
}

function pickRandomHangmanWord(){
const filtered = hmCategory === "all" ? HANGMAN_WORDS_BANK : HANGMAN_WORDS_BANK.filter(w => w.cat === hmCategory);
return filtered[Math.floor(Math.random() * filtered.length)] || HANGMAN_WORDS_BANK[0];
}

function resetHangmanGame(){
hmCelebrated = false;
hideHangmanWinnerBanner();
hmLives = 6;
hmGuessedLetters.clear();
hmCurrentWordObj = pickRandomHangmanWord();
renderHangmanUI();

if(hmMode === "live" && hmRoomCode){
fetch(hangmanRoomUrl(hmRoomCode), {
method: "PATCH",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({
word: hmCurrentWordObj.word,
hint: hmCurrentWordObj.hint,
cat: hmCurrentWordObj.cat,
guessed: "",
lives: 6,
score: hmScore,
updatedAt: Date.now()
})
}).catch(() => {});
}
}

function nextHangmanWordLive(){
if(hmMode !== "live" || !hmRoomCode) return;
const item = pickRandomHangmanWord();
fetch(hangmanRoomUrl(hmRoomCode), {
method: "PATCH",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({
word: item.word,
hint: item.hint,
cat: item.cat,
guessed: "",
lives: 6,
updatedAt: Date.now()
})
}).catch(() => {});
}

async function joinHangmanLiveRoom(){
const rawCode = (document.getElementById("hmRoomCodeInput").value || "").trim().replace(/[^a-zA-Z0-9_-]/g, "");
if(!rawCode){
document.getElementById("hmLiveStatusText").innerText = "Lütfen bir oda kodu yaz.";
return;
}
hmRoomCode = rawCode;
hmCelebrated = false;
hideHangmanWinnerBanner();
document.getElementById("hmLiveStatusText").innerText = "Odaya bağlanıyor...";

try{
const res = await fetch(hangmanRoomUrl(hmRoomCode));
let data = await res.json();
if(!data){
const item = pickRandomHangmanWord();
data = {
word: item.word,
hint: item.hint,
cat: item.cat,
guessed: "",
lives: 6,
score: 0,
updatedAt: Date.now()
};
await fetch(hangmanRoomUrl(hmRoomCode), {
method: "PUT",
headers: { "Content-Type": "application/json" },
body: JSON.stringify(data)
});
}
stopHangmanLiveSync();
await pollHangmanLiveRoom();
hmPollTimer = setInterval(pollHangmanLiveRoom, 600);
}catch(_e){
document.getElementById("hmLiveStatusText").innerText = "Bağlantı hatası";
}
}

async function pollHangmanLiveRoom(){
if(!hmRoomCode || activeWindowType !== "hangman" || hmMode !== "live") return;
try{
const res = await fetch(hangmanRoomUrl(hmRoomCode));
const data = await res.json();
if(!data) return;

document.getElementById("hmLiveStatusText").innerText = `Oda: ${hmRoomCode} · Canlı Oda Aktif`;
hmCurrentWordObj = { word: data.word, hint: data.hint, cat: data.cat };
hmLives = Number(data.lives ?? 6);
hmScore = Number(data.score ?? 0);
hmGuessedLetters = new Set((data.guessed || "").split("").filter(Boolean));
renderHangmanUI();
}catch(_e){}
}

function hideHangmanWinnerBanner(){
const banner = document.getElementById("hmWinnerBanner");
if(banner){ banner.classList.add("hidden"); banner.innerHTML = ""; }
}

function showHangmanWinnerBanner(htmlText){
const banner = document.getElementById("hmWinnerBanner");
if(!banner) return;
banner.innerHTML = htmlText;
banner.classList.remove("hidden");
if(!hmCelebrated){
hmCelebrated = true;
triggerFireworks(7);
spawnConfetti(isMobile ? 16 : 28);
}
}

function renderHangmanUI(){
const lEl = document.getElementById("hmLivesEl");
const sEl = document.getElementById("hmScoreEl");
const hEl = document.getElementById("hmHintEl");
if(!lEl) return;

lEl.innerText = hmLives;
sEl.innerText = hmScore;
hEl.innerText = `💡 İpucu: ${hmCurrentWordObj ? hmCurrentWordObj.hint : ""}`;

const catLabels = { all: "Karışık", city: "Şehir & Ülke", nature: "Doğa & Hayvan", sci: "Bilim & Uzay", life: "Günlük & Duygu" };
document.getElementById("hmCategoryTitleEl").innerText = `Kategori: ${catLabels[hmCategory] || "Mega"}`;

const slotsBox = document.getElementById("hmWordSlots");
slotsBox.innerHTML = "";
if(!hmCurrentWordObj) return;

const word = hmCurrentWordObj.word;
let allRevealed = true;

for(let i = 0; i < word.length; i++){
const ch = word[i];
const slot = document.createElement("div");
if(ch === " "){
slot.className = "hm-slot space";
}else{
slot.className = "hm-slot";
if(hmGuessedLetters.has(ch) || hmLives <= 0){
slot.innerText = ch;
slot.classList.add("revealed");
}else{
slot.innerText = "_";
allRevealed = false;
}
}
slotsBox.appendChild(slot);
}

const kbBox = document.getElementById("hmKeyboard");
kbBox.innerHTML = "";
const alphabet = "ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ";

alphabet.split("").forEach((letter) => {
const btn = document.createElement("button");
btn.type = "button";
btn.className = "hm-key";
btn.innerText = letter;

if(hmGuessedLetters.has(letter)){
btn.disabled = true;
if(word.includes(letter)) btn.classList.add("ok");
else btn.classList.add("bad");
}

if(hmLives <= 0 || allRevealed){
btn.disabled = true;
}

btn.onclick = () => handleHangmanGuess(letter);
kbBox.appendChild(btn);
});

if(allRevealed && hmLives > 0){
hmScore += 15;
showHangmanWinnerBanner(`🎉 TEBRİKLER! Kelimeyi Bildin: <b>${word}</b> (+15 Puan) 🌟`);
}else if(hmLives <= 0){
showHangmanWinnerBanner(`💀 OYUN BİTTİ! Doğru Kelime: <b>${word}</b> 💔`);
}
}

async function handleHangmanGuess(letter){
if(hmGuessedLetters.has(letter) || hmLives <= 0) return;
hmGuessedLetters.add(letter);

if(hmCurrentWordObj.word.includes(letter)){
hmScore += 5;
}else{
hmLives--;
}

renderHangmanUI();

if(hmMode === "live" && hmRoomCode){
try{
const guessedStr = Array.from(hmGuessedLetters).join("");
await fetch(hangmanRoomUrl(hmRoomCode), {
method: "PATCH",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({
guessed: guessedStr,
lives: hmLives,
score: hmScore,
updatedAt: Date.now()
})
});
}catch(_e){}
}
}

// HAFIZA KAPIŞMASI
const MEMORY_THEMES = {
love: ["❤️", "💖", "💘", "💋", "💍", "🌹", "✨", "🥰", "💌", "⭐", "🌙", "🫶", "🎁", "🕊️", "🌸", "🔥", "🍓", "🥂"],
nature: ["🐶", "🐱", "🐰", "🦊", "🦁", "🐨", "🐼", "🐯", "🐵", "🦄", "🌸", "🌻", "🍀", "🍎", "🍉", "🐬", "🦋", "🐝"],
space: ["🚀", "🛸", "🌍", "🌕", "⭐", "🪐", "👽", "☄️", "🛰️", "🌌", "🔭", "👾", "⚡", "🔥", "💎", "👑", "🔮", "⚡"],
mix: ["❤️", "🚀", "🐶", "🌸", "⭐", "🍕", "🎸", "🐱", "💎", "🎁", "⚽", "🌈", "🎧", "🍀", "🍦", "🎨", "🚗", "🧸"]
};

let memSize = 20;
let memTheme = "love";
let memMode = "solo";
let memCards = [];
let memFlippedIndices = [];
let memMatchedPairs = 0;
let memLockBoard = false;
let memCombo = 0;
let memScore1 = 0;
let memScore2 = 0;
let memTurn = 1;

let memLiveSide = "blue";
let memRoomCode = "";
let memPollTimer = null;
let memCelebrated = false;

function setMemorySize(sz){
memSize = sz;
document.getElementById("memSize16").classList.toggle("active-mode", sz === 16);
document.getElementById("memSize20").classList.toggle("active-mode", sz === 20);
document.getElementById("memSize36").classList.toggle("active-mode", sz === 36);
startMemoryGame();
}

function setMemoryTheme(th){
memTheme = th;
document.getElementById("memThemeLove").classList.toggle("active-mode", th === "love");
document.getElementById("memThemeNature").classList.toggle("active-mode", th === "nature");
document.getElementById("memThemeSpace").classList.toggle("active-mode", th === "space");
document.getElementById("memThemeMix").classList.toggle("active-mode", th === "mix");
startMemoryGame();
}

function setMemoryMode(mode){
memMode = mode;
memCelebrated = false;
document.getElementById("memModeSoloBtn").classList.toggle("active-mode", mode === "solo");
document.getElementById("memModeLiveBtn").classList.toggle("active-mode", mode === "live");
document.getElementById("memoryLivePanel").classList.toggle("hidden", mode !== "live");
document.getElementById("memScore1Lbl").classList.toggle("hidden", mode === "solo");
document.getElementById("memScore2Lbl").classList.toggle("hidden", mode === "solo");
document.getElementById("memTurnLbl").classList.toggle("hidden", mode === "solo");

if(mode === "solo"){
stopMemoryLiveSync();
startMemoryGame();
}
}

function selectMemoryLiveSide(side){
memLiveSide = side;
document.getElementById("memSideBlueBtn").classList.toggle("active-mode", side === "blue");
document.getElementById("memSidePinkBtn").classList.toggle("active-mode", side === "pink");
}

function stopMemoryLiveSync(){
if(memPollTimer){ clearInterval(memPollTimer); memPollTimer = null; }
}

function memoryRoomUrl(code){
const base = FIREBASE_DB_URL.replace(/\/+$/, "");
return `${base}/memory_rooms/${encodeURIComponent(code)}.json`;
}

function startMemoryGame(){
memCelebrated = false;
hideMemoryWinnerBanner();
memFlippedIndices = [];
memMatchedPairs = 0;
memLockBoard = false;
memCombo = 0;
memScore1 = 0;
memScore2 = 0;
memTurn = 1;

const totalCards = memSize;
const pairsNeeded = totalCards / 2;
const pool = MEMORY_THEMES[memTheme] || MEMORY_THEMES.love;
const icons = [...pool].sort(() => Math.random() - 0.5).slice(0, pairsNeeded);
const deck = [...icons, ...icons].map((icon, idx) => ({ id: idx, icon, isFlipped: false, isMatched: false }));

for(let i = deck.length - 1; i > 0; i--){
const j = Math.floor(Math.random() * (i + 1));
[deck[i], deck[j]] = [deck[j], deck[i]];
}
memCards = deck;
renderMemoryUI();

if(memMode === "live" && memRoomCode){
pushMemoryLiveState();
}
}

async function joinMemoryLiveRoom(){
const rawCode = (document.getElementById("memRoomCodeInput").value || "").trim().replace(/[^a-zA-Z0-9_-]/g, "");
if(!rawCode){
document.getElementById("memLiveStatusText").innerText = "Lütfen bir oda kodu yaz.";
return;
}
memRoomCode = rawCode;
memCelebrated = false;
hideMemoryWinnerBanner();
document.getElementById("memLiveStatusText").innerText = "Oda bağlanıyor...";

try{
const res = await fetch(memoryRoomUrl(memRoomCode));
let data = await res.json();
if(!data){
const pairsNeeded = memSize / 2;
const pool = MEMORY_THEMES[memTheme] || MEMORY_THEMES.love;
const icons = [...pool].sort(() => Math.random() - 0.5).slice(0, pairsNeeded);
const deck = [...icons, ...icons].map((icon, idx) => ({ id: idx, icon, isFlipped: false, isMatched: false })).sort(() => Math.random() - 0.5);

data = {
cards: deck,
size: memSize,
theme: memTheme,
score1: 0,
score2: 0,
turn: 1,
flipped: [],
matchedPairs: 0,
updatedAt: Date.now()
};
await fetch(memoryRoomUrl(memRoomCode), {
method: "PUT",
headers: { "Content-Type": "application/json" },
body: JSON.stringify(data)
});
}
stopMemoryLiveSync();
await pollMemoryLiveRoom();
memPollTimer = setInterval(pollMemoryLiveRoom, 600);
}catch(_e){
document.getElementById("memLiveStatusText").innerText = "Bağlantı hatası";
}
}

async function pushMemoryLiveState(){
if(!memRoomCode || memMode !== "live") return;
try{
await fetch(memoryRoomUrl(memRoomCode), {
method: "PATCH",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({
cards: memCards,
score1: memScore1,
score2: memScore2,
turn: memTurn,
flipped: memFlippedIndices,
matchedPairs: memMatchedPairs,
updatedAt: Date.now()
})
});
}catch(_e){}
}

async function pollMemoryLiveRoom(){
if(!memRoomCode || activeWindowType !== "memory" || memMode !== "live") return;
try{
const res = await fetch(memoryRoomUrl(memRoomCode));
const data = await res.json();
if(!data) return;

document.getElementById("memLiveStatusText").innerText = `Oda: ${memRoomCode} · Canlı Hafıza Aktif`;
memCards = data.cards || memCards;
memScore1 = Number(data.score1 || 0);
memScore2 = Number(data.score2 || 0);
memTurn = Number(data.turn || 1);
memFlippedIndices = data.flipped || [];
memMatchedPairs = Number(data.matchedPairs || 0);
renderMemoryUI();
}catch(_e){}
}

function hideMemoryWinnerBanner(){
const banner = document.getElementById("memWinnerBanner");
if(banner){ banner.classList.add("hidden"); banner.innerHTML = ""; }
}

function showMemoryWinnerBanner(htmlText){
const banner = document.getElementById("memWinnerBanner");
if(!banner) return;
banner.innerHTML = htmlText;
banner.classList.remove("hidden");
if(!memCelebrated){
memCelebrated = true;
triggerFireworks(8);
spawnConfetti(isMobile ? 18 : 30);
}
}

function renderMemoryUI(){
const grid = document.getElementById("memGrid");
if(!grid) return;
grid.innerHTML = "";

const cols = memSize === 36 ? 6 : 5;
grid.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;

const s1El = document.getElementById("memScore1El");
const s2El = document.getElementById("memScore2El");
const tEl = document.getElementById("memTurnLbl");
if(s1El) s1El.innerText = memScore1;
if(s2El) s2El.innerText = memScore2;

const mySideNum = memLiveSide === "blue" ? 1 : 2;
if(memMode === "live"){
if(tEl) tEl.innerText = memTurn === mySideNum ? "Sıra: Sende!" : "Sıra: Rakipte...";
}else{
if(tEl) tEl.innerText = `Tek Kişilik (Combo: x${memCombo + 1})`;
}

memCards.forEach((card, index) => {
const btn = document.createElement("button");
btn.type = "button";
btn.className = "mem-card";

const isFlipped = card.isMatched || card.isFlipped || memFlippedIndices.includes(index);
if(isFlipped){
btn.innerText = card.icon;
btn.classList.add("open");
if(card.isMatched) btn.classList.add("matched");
}else{
btn.innerText = "❓";
}

btn.onclick = () => handleMemoryCardClick(index);
grid.appendChild(btn);
});

const totalPairs = memSize / 2;
if(memMatchedPairs >= totalPairs && totalPairs > 0){
if(memMode === "solo"){
showMemoryWinnerBanner(`🎆 TEBRİKLER! Tüm Kartları Eşleştirdin! 🌟`);
}else{
const winName = memScore1 > memScore2 ? "💙 Mavi" : (memScore2 > memScore1 ? "💖 Pembe" : "Berabere");
showMemoryWinnerBanner(`🎆 OYUN BİTTİ! ŞAMPİYON: ${winName} (${memScore1} - ${memScore2})! 🎆`);
}
}
}

async function handleMemoryCardClick(index){
if(memLockBoard) return;
const card = memCards[index];
if(card.isMatched || card.isFlipped || memFlippedIndices.includes(index)) return;

if(memMode === "live"){
const myNum = memLiveSide === "blue" ? 1 : 2;
if(memTurn !== myNum) return;
}

card.isFlipped = true;
memFlippedIndices.push(index);
renderMemoryUI();

if(memFlippedIndices.length === 2){
memLockBoard = true;
const [idx1, idx2] = memFlippedIndices;
const c1 = memCards[idx1];
const c2 = memCards[idx2];

if(c1.icon === c2.icon){
c1.isMatched = true;
c2.isMatched = true;
memMatchedPairs++;
memFlippedIndices = [];
memLockBoard = false;

if(memMode === "solo"){
memCombo++;
memScore1 += 10 * memCombo;
}else{
if(memTurn === 1) memScore1 += 10;
else memScore2 += 10;
}
renderMemoryUI();
if(memMode === "live") pushMemoryLiveState();
}else{
setTimeout(() => {
c1.isFlipped = false;
c2.isFlipped = false;
memFlippedIndices = [];
memLockBoard = false;
if(memMode === "solo") memCombo = 0;
memTurn = memTurn === 1 ? 2 : 1;
renderMemoryUI();
if(memMode === "live") pushMemoryLiveState();
}, 900);
}
}else{
if(memMode === "live") pushMemoryLiveState();
}
}

// SOS MEGA STRATEJİ
let sosSize = 5;
let sosMode = "bot";
let sosChar = "S";
let sosBoard = [];
let sosTurn = "blue";
let sosBlueScore = 0;
let sosPinkScore = 0;
let sosLastHits = [];
let sosLiveSide = "blue";
let sosRoomCode = "";
let sosPollTimer = null;
let sosCelebrated = false;

function setSosSize(sz){
sosSize = sz;
document.getElementById("sosSize3").classList.toggle("active-mode", sz === 3);
document.getElementById("sosSize5").classList.toggle("active-mode", sz === 5);
document.getElementById("sosSize7").classList.toggle("active-mode", sz === 7);
startSosGame();
}

function setSosMode(mode){
sosMode = mode;
sosCelebrated = false;
document.getElementById("sosModeBotBtn").classList.toggle("active-mode", mode === "bot");
document.getElementById("sosMode2pBtn").classList.toggle("active-mode", mode === "2p");
document.getElementById("sosModeLiveBtn").classList.toggle("active-mode", mode === "live");
document.getElementById("sosLivePanel").classList.toggle("hidden", mode !== "live");
if(mode !== "live") stopSosLiveSync();
startSosGame();
}

function setSosChar(ch){
sosChar = ch;
document.getElementById("sosCharS").classList.toggle("active-mode", ch === "S");
document.getElementById("sosCharO").classList.toggle("active-mode", ch === "O");
}

function selectSosLiveSide(side){
sosLiveSide = side;
document.getElementById("sosSideBlueBtn").classList.toggle("active-mode", side === "blue");
document.getElementById("sosSidePinkBtn").classList.toggle("active-mode", side === "pink");
}

function stopSosLiveSync(){
if(sosPollTimer){ clearInterval(sosPollTimer); sosPollTimer = null; }
}

function sosRoomUrl(code){
const base = FIREBASE_DB_URL.replace(/\/+$/, "");
return `${base}/sos_rooms/${encodeURIComponent(code)}.json`;
}

function startSosGame(){
sosCelebrated = false;
hideSosWinnerBanner();
sosBlueScore = 0;
sosPinkScore = 0;
sosTurn = "blue";
sosLastHits = [];
sosBoard = Array(sosSize).fill(0).map(() => Array(sosSize).fill(""));
renderSosUI();

if(sosMode === "live" && sosRoomCode){
pushSosLiveState();
}
}

async function joinSosLiveRoom(){
const rawCode = (document.getElementById("sosRoomCodeInput").value || "").trim().replace(/[^a-zA-Z0-9_-]/g, "");
if(!rawCode){
document.getElementById("sosLiveStatusText").innerText = "Lütfen bir oda kodu yaz.";
return;
}
sosRoomCode = rawCode;
sosCelebrated = false;
hideSosWinnerBanner();
document.getElementById("sosLiveStatusText").innerText = "Odaya bağlanıyor...";

try{
const res = await fetch(sosRoomUrl(sosRoomCode));
let data = await res.json();
if(!data){
data = {
board: Array(sosSize).fill(0).map(() => Array(sosSize).fill("")),
size: sosSize,
turn: "blue",
blueScore: 0,
pinkScore: 0,
updatedAt: Date.now()
};
await fetch(sosRoomUrl(sosRoomCode), {
method: "PUT",
headers: { "Content-Type": "application/json" },
body: JSON.stringify(data)
});
}
stopSosLiveSync();
await pollSosLiveRoom();
sosPollTimer = setInterval(pollSosLiveRoom, 600);
}catch(_e){
document.getElementById("sosLiveStatusText").innerText = "Bağlantı hatası";
}
}

async function pushSosLiveState(){
if(!sosRoomCode || sosMode !== "live") return;
try{
await fetch(sosRoomUrl(sosRoomCode), {
method: "PATCH",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({
board: sosBoard,
turn: sosTurn,
blueScore: sosBlueScore,
pinkScore: sosPinkScore,
updatedAt: Date.now()
})
});
}catch(_e){}
}

async function pollSosLiveRoom(){
if(!sosRoomCode || activeWindowType !== "sos" || sosMode !== "live") return;
try{
const res = await fetch(sosRoomUrl(sosRoomCode));
const data = await res.json();
if(!data) return;

document.getElementById("sosLiveStatusText").innerText = `Oda: ${sosRoomCode} · Canlı SOS Aktif`;
sosBoard = data.board || sosBoard;
sosSize = sosBoard.length || 5;
sosTurn = data.turn || "blue";
sosBlueScore = Number(data.blueScore || 0);
sosPinkScore = Number(data.pinkScore || 0);
renderSosUI();
}catch(_e){}
}

function hideSosWinnerBanner(){
const banner = document.getElementById("sosWinnerBanner");
if(banner){ banner.classList.add("hidden"); banner.innerHTML = ""; }
}

function showSosWinnerBanner(htmlText){
const banner = document.getElementById("sosWinnerBanner");
if(!banner) return;
banner.innerHTML = htmlText;
banner.classList.remove("hidden");
if(!sosCelebrated){
sosCelebrated = true;
triggerFireworks(9);
spawnConfetti(isMobile ? 18 : 32);
}
}

function checkSosFormations(r, c, playerColor){
let formed = 0;
const n = sosSize;
const dirs = [[0,1],[1,0],[1,1],[1,-1]];

for(let [dr, dc] of dirs){
for(let start = -2; start <= 0; start++){
const r1 = r + start * dr;
const c1 = c + start * dc;
const r2 = r1 + dr;
const c2 = c1 + dc;
const r3 = r2 + dr;
const c3 = c2 + dc;

if(r1 >= 0 && r1 < n && c1 >= 0 && c1 < n &&
   r2 >= 0 && r2 < n && c2 >= 0 && c2 < n &&
   r3 >= 0 && r3 < n && c3 >= 0 && c3 < n){
if(sosBoard[r1][c1] === "S" && sosBoard[r2][c2] === "O" && sosBoard[r3][c3] === "S"){
formed++;
sosLastHits.push(`${r1}-${c1}`, `${r2}-${c2}`, `${r3}-${c3}`);
}
}
}
}
return formed;
}

function isSosBoardFull(){
for(let r = 0; r < sosSize; r++){
for(let c = 0; c < sosSize; c++){
if(sosBoard[r][c] === "") return false;
}
}
return true;
}

function renderSosUI(){
const grid = document.getElementById("sosGrid");
if(!grid) return;
grid.innerHTML = "";
grid.style.gridTemplateColumns = `repeat(${sosSize}, minmax(0, 1fr))`;

const bEl = document.getElementById("sosBlueScoreEl");
const pEl = document.getElementById("sosPinkScoreEl");
const tEl = document.getElementById("sosTurnLbl");
if(bEl) bEl.innerText = sosBlueScore;
if(pEl) pEl.innerText = sosPinkScore;

const turnName = sosTurn === "blue" ? "Mavi" : (sosMode === "bot" ? "Bot" : "Pembe");
if(tEl) tEl.innerText = `Sıra: ${turnName} (${sosChar})`;

for(let r = 0; r < sosSize; r++){
for(let c = 0; c < sosSize; c++){
const btn = document.createElement("button");
btn.type = "button";
btn.className = "sos-cell";
const val = sosBoard[r][c];
if(val) btn.innerText = val;

if(val === "S") btn.classList.add("s-blue");
if(val === "O") btn.classList.add("s-pink");
if(sosLastHits.includes(`${r}-${c}`)) btn.classList.add("sos-hit");

btn.onclick = () => handleSosCellClick(r, c);
grid.appendChild(btn);
}
}

if(isSosBoardFull()){
let winText = "";
if(sosBlueScore > sosPinkScore) winText = `🎆 ŞAMPİYON: 💙 MAVİ (${sosBlueScore} - ${sosPinkScore})! 🎆`;
else if(sosPinkScore > sosBlueScore) winText = `🎆 ŞAMPİYON: 💖 PEMBE (${sosPinkScore} - ${sosBlueScore})! 🎆`;
else winText = `🎆 BERABERE! (${sosBlueScore} - ${sosPinkScore}) 🎆`;
showSosWinnerBanner(winText);
}
}

async function handleSosCellClick(r, c){
if(sosBoard[r][c] !== "") return;
if(sosMode === "live"){
const myColor = sosLiveSide;
if(sosTurn !== myColor) return;
}

sosLastHits = [];
sosBoard[r][c] = sosChar;
const formed = checkSosFormations(r, c, sosTurn);

if(formed > 0){
if(sosTurn === "blue") sosBlueScore += formed;
else sosPinkScore += formed;
}else{
sosTurn = sosTurn === "blue" ? "pink" : "blue";
}

renderSosUI();
if(sosMode === "live") pushSosLiveState();

if(sosMode === "bot" && sosTurn === "pink" && !isSosBoardFull()){
setTimeout(botSosPlay, 550);
}
}

function botSosPlay(){
if(isSosBoardFull()) return;
const empties = [];
for(let r = 0; r < sosSize; r++){
for(let c = 0; c < sosSize; c++){
if(sosBoard[r][c] === "") empties.push({r, c});
}
}
if(empties.length === 0) return;
const cell = empties[Math.floor(Math.random() * empties.length)];
const charChoice = Math.random() > 0.5 ? "S" : "O";
sosBoard[cell.r][cell.c] = charChoice;
const formed = checkSosFormations(cell.r, cell.c, "pink");
if(formed > 0){
sosPinkScore += formed;
}else{
sosTurn = "blue";
}
renderSosUI();
}

let starSpeedMode = 0;
const starSpeeds = [
{ name: "Normal", anim: "moveStars 32s linear infinite, twinkleStars 4s ease-in-out infinite alternate" },
{ name: "Hızlı 🚀", anim: "moveStars 12s linear infinite, twinkleStars 2s ease-in-out infinite alternate" },
{ name: "Durağan 🌙", anim: "none" }
];

function toggleStarSpeed(){
starSpeedMode = (starSpeedMode + 1) % starSpeeds.length;
const st = starSpeeds[starSpeedMode];
const starsBg = document.getElementById("starsBg");
const starSpeedBtn = document.getElementById("starSpeedBtn");
if(starsBg) starsBg.style.animation = st.anim;
if(starSpeedBtn) starSpeedBtn.innerText = `🌟 Yıldız Hızı: ${st.name}`;
}

setInterval(() => {
if(document.hidden) return;
const heart = document.createElement("div");
heart.innerHTML = "❤️";
heart.style.position = "fixed";
heart.style.left = (Math.random() * 100) + "vw";
heart.style.bottom = "-20px";
heart.style.fontSize = "20px";
heart.style.pointerEvents = "none";
heart.style.zIndex = "999";
document.body.appendChild(heart);

let pos = -20;
const move = setInterval(() => {
pos += 2;
heart.style.bottom = pos + "px";
if(pos > window.innerHeight){
heart.remove();
clearInterval(move);
}
}, 30);
}, 2500);

function spawnShootingStar(){
const star = document.createElement("div");
star.className = "shooting-star";
star.style.top = (Math.random() * 40) + "vh";
star.style.left = (55 + Math.random() * 45) + "vw";
document.body.appendChild(star);
setTimeout(() => star.remove(), 1450);
}
setInterval(spawnShootingStar, 6000);

function spawnBurst(x, y){
const icons = ["❤️", "💖", "✨", "🫶"];
const count = isMobile ? 4 : 6;
for(let i = 0; i < count; i++){
const b = document.createElement("span");
b.className = "burst-heart";
b.innerHTML = icons[i % icons.length];
b.style.left = x + "px";
b.style.top = y + "px";
const angle = (Math.PI * 2 / count) * i;
const dist = 42 + Math.random() * 30;
b.style.setProperty("--dx", Math.cos(angle) * dist + "px");
b.style.setProperty("--dy", Math.sin(angle) * dist + "px");
document.body.appendChild(b);
setTimeout(() => b.remove(), 860);
}
}

document.addEventListener("click", (e) => {
if(e.target.closest("button, input, select, textarea, a, label, .card, .letter, .cat-nav, .lightbox, .game-window-backdrop")) return;
spawnBurst(e.clientX, e.clientY);
});

const starsBg = document.getElementById("starsBg");
if(!isMobile && starsBg){
document.addEventListener("mousemove", (e) => {
const moveX = (e.clientX / window.innerWidth - 0.5) * -18;
const moveY = (e.clientY / window.innerHeight - 0.5) * -18;
starsBg.style.transform = `translate(${moveX}px, ${moveY}px)`;
});
}

function handleScrollReveal(){
const winH = window.innerHeight;
const docH = document.documentElement.scrollHeight - winH;
const scrolled = window.scrollY;
const pct = docH > 0 ? Math.min(100, Math.max(0, (scrolled / docH) * 100)) : 0;
const prog = document.getElementById("progressBar");
if(prog) prog.style.width = pct + "%";

const topBtn = document.getElementById("scrollTopBtn");
if(topBtn){
if(scrolled > 450) topBtn.classList.add("show");
else topBtn.classList.remove("show");
}

document.querySelectorAll(".section").forEach((sec) => {
if(sec.getBoundingClientRect().top < winH * 0.9) sec.classList.add("visible");
});

const navLinks = document.querySelectorAll("#catNav a");
let currentId = "sec-biz";
navLinks.forEach((link) => {
const target = document.querySelector(link.getAttribute("href"));
if(target && target.getBoundingClientRect().top <= winH * 0.4) currentId = target.id;
});
navLinks.forEach((link) => link.classList.toggle("active", link.getAttribute("href") === "#" + currentId));
}

window.addEventListener("scroll", handleScrollReveal, { passive: true });
window.addEventListener("resize", handleScrollReveal);

function dilek(){
const dRes = document.getElementById("dilekSonuc");
if(dRes) dRes.innerHTML = "❤️‍🩹🫶🏻 Benden başka dileğin olmadığını bende biliyorum aşkımm 😘";
spawnShootingStar();
spawnBurst(window.innerWidth / 2, window.innerHeight / 2);
spawnConfetti(isMobile ? 12 : 22);
}

const fotograflar = ["FOTO1.jpg", "FOTO2.jpg", "FOTO3.jpg", "FOTO4.jpg", "FOTO5.jpg", "FOTO6.jpg"];
const aciklamalar = [
"📸 Bir Özlemin Başlangıcı ❤️",
"🌙 Birlikte Geçen Güzel Bir Gün",
"💍 En Sevdiğim Kare",
"🫶 Seninle",
"✨ Gülüşünü Seviyorum",
"❤️ Biz"
];
let aktifFoto = 0;
let autoSlideTimer = null;

function sonrakiFoto(){ aktifFoto = (aktifFoto + 1) % fotograflar.length; guncelleFoto(); }
function oncekiFoto(){ aktifFoto = (aktifFoto - 1 + fotograflar.length) % fotograflar.length; guncelleFoto(); }

function guncelleFoto(){
const imgEl = document.getElementById("galeriFoto");
const lbImg = document.getElementById("lightboxImg");
const lbCap = document.getElementById("lightboxCaption");
if(!imgEl) return;
imgEl.classList.add("fading");
setTimeout(() => {
imgEl.src = fotograflar[aktifFoto];
const fNo = document.getElementById("fotoNo");
const fAc = document.getElementById("fotoAciklama");
if(fNo) fNo.innerText = `${aktifFoto + 1} / ${fotograflar.length}`;
if(fAc) fAc.innerHTML = aciklamalar[aktifFoto];
imgEl.classList.remove("fading");
if(lbImg) lbImg.src = fotograflar[aktifFoto];
if(lbCap) lbCap.innerHTML = `${aciklamalar[aktifFoto]} (${aktifFoto + 1}/${fotograflar.length})`;
}, 160);
}

function attachSwipe(el){
if(!el) return;
let startX = 0;
let startY = 0;
el.addEventListener("touchstart", (e) => {
if(!e.touches || e.touches.length === 0) return;
startX = e.touches[0].clientX;
startY = e.touches[0].clientY;
}, { passive: true });

el.addEventListener("touchend", (e) => {
if(!e.changedTouches || e.changedTouches.length === 0) return;
const dx = e.changedTouches[0].clientX - startX;
const dy = e.changedTouches[0].clientY - startY;
if(Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2){
if(dx < 0) sonrakiFoto();
else oncekiFoto();
}
}, { passive: true });
}

attachSwipe(document.getElementById("galleryBox"));
attachSwipe(document.getElementById("lightbox"));

function toggleAutoSlide(){
const btn = document.getElementById("autoSlideBtn");
if(!btn) return;
if(autoSlideTimer){
clearInterval(autoSlideTimer);
autoSlideTimer = null;
btn.classList.remove("active-slide");
btn.innerText = "▶️ Otomatik Slayt";
}else{
btn.classList.add("active-slide");
btn.innerText = "⏸️ Slaytı Durdur";
autoSlideTimer = setInterval(sonrakiFoto, 2800);
}
}

function openLightbox(){
const lb = document.getElementById("lightbox");
const lbImg = document.getElementById("lightboxImg");
const lbCap = document.getElementById("lightboxCaption");
if(!lb) return;
if(lbImg) lbImg.src = fotograflar[aktifFoto];
if(lbCap) lbCap.innerHTML = `${aciklamalar[aktifFoto]} (${aktifFoto + 1}/${fotograflar.length})`;
lb.classList.remove("hidden");
}

function closeLightbox(e){
const lb = document.getElementById("lightbox");
if(!lb) return;
if(e.target.id === "lightbox" || e.target.classList.contains("lightbox-close")){
lb.classList.add("hidden");
}
}

document.addEventListener("keydown", (e) => {
const content = document.getElementById("content");
if(content && content.classList.contains("hidden")) return;
if(e.key === "ArrowRight") sonrakiFoto();
if(e.key === "ArrowLeft") oncekiFoto();
if(e.key === "Escape"){
const lb = document.getElementById("lightbox");
if(lb) lb.classList.add("hidden");
closeNotesModal();
closeCloudGalleryModal();
closeMovieModal();
closeMusicPlayerModal();
closeGameWindow();
const drop = document.getElementById("controlMenuDropdown");
if(drop) drop.classList.add("hidden-menu");
}
});

const temalar = [
  "radial-gradient(circle at 15% 15%, #2b0f26 0%, #140818 48%, #09040e 100%)", // Gece Kadifesi (Varsayılan)
  "radial-gradient(circle at 80% 10%, #3d0c24 0%, #1f0514 55%, #0d0208 100%)", // Yakut & Gül Altını
  "radial-gradient(circle at 20% 80%, #1b1538 0%, #0d0a1f 55%, #060410 100%)", // Gece Safiri & Şampanya
  "radial-gradient(circle at 50% 20%, #2c1623 0%, #170a12 60%, #0a0408 100%)"  // Mürdüm Rüyası
];
let aktifTema = 0;

function temaDegistir(){
aktifTema = (aktifTema + 1) % temalar.length;
document.documentElement.style.setProperty("--bg-grad", temalar[aktifTema]);
const drop = document.getElementById("controlMenuDropdown");
if(drop) drop.classList.add("hidden-menu");
}

/* CANLI SOHBET SCRIPTLERİ */
let activeLiveChatRoom = "";
let liveChatPollTimer = null;

function openLiveChatModal(){
document.getElementById("liveChatModalBackdrop").classList.remove("hidden");
const menu = document.getElementById("controlMenuDropdown");
if(menu) menu.classList.add("hidden-menu");
if(activeLiveChatRoom) pollLiveChatData();
}

function closeLiveChatModal(){
document.getElementById("liveChatModalBackdrop").classList.add("hidden");
}

function liveChatUrl(code){
return `${FIREBASE_DB_URL.replace(/\/+$/, "")}/live_chat_rooms_v1/${encodeURIComponent(code)}.json`;
}

async function joinLiveChatRoom(){
const code = (document.getElementById("liveChatRoomInput").value || "").trim().replace(/[^a-zA-Z0-9_-]/g, "");
if(!code){
document.getElementById("liveChatStatusText").innerText = "Lütfen bir oda kodu yaz.";
return;
}
activeLiveChatRoom = code;
document.getElementById("liveChatStatusText").innerText = "Odaya bağlanılıyor...";

try{
let res = await fetch(liveChatUrl(code));
let data = await res.json();
if(!data){
data = {
messages: [
{ id: "m1", author: "Mert", text: "Canlı sohbet odasına hoş geldin sevgilim ❤️", time: "17:00" }
],
updatedAt: Date.now()
};
await fetch(liveChatUrl(code), { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
}
document.getElementById("liveChatStatusText").innerText = `Oda: ${code} · Bağlandı 💬`;
if(liveChatPollTimer) clearInterval(liveChatPollTimer);
liveChatPollTimer = setInterval(pollLiveChatData, 1500);
pollLiveChatData();
}catch(_e){
document.getElementById("liveChatStatusText").innerText = "Bağlantı hatası.";
}
}

async function sendLiveChatMessage(){
const input = document.getElementById("liveChatMsgInput");
const text = (input.value || "").trim();
if(!text || !activeLiveChatRoom) return;
input.value = "";

const timeStr = new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
const newMsg = {
id: "msg_" + Math.random().toString(36).substring(2, 8),
author: "Anonim 💌",
text,
time: timeStr
};

try{
const res = await fetch(liveChatUrl(activeLiveChatRoom));
const data = await res.json() || { messages: [] };
const messages = data.messages || [];
messages.push(newMsg);
if(messages.length > 50) messages.shift();

await fetch(liveChatUrl(activeLiveChatRoom), {
method: "PATCH",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({ messages, updatedAt: Date.now() })
});
pollLiveChatData();
}catch(_e){}
}

async function pollLiveChatData(){
if(!activeLiveChatRoom) return;
try{
const res = await fetch(liveChatUrl(activeLiveChatRoom));
const data = await res.json();
if(!data) return;

const feed = document.getElementById("liveChatFeed");
feed.innerHTML = "";
(data.messages || []).forEach(msg => {
const bubble = document.createElement("div");
bubble.style.padding = "7px 11px";
bubble.style.borderRadius = "10px";
bubble.style.background = "rgba(255, 95, 157, 0.16)";
bubble.style.fontSize = "13px";
bubble.style.lineHeight = "1.45";
bubble.innerHTML = `<span style="font-weight:700;color:#ff5f9d;">Anonim 💌</span> <span style="opacity:0.6;font-size:11px;">(${msg.time})</span><br>${msg.text}`;
feed.appendChild(bubble);
});
feed.scrollTop = feed.scrollHeight;
}catch(_e){}
}

// Kalıcı Çalma Listesi ve Müzik Oynatıcı Yönetimi
let playlist = [
  { id: "default_1", name: "Rafat Hasanlı - Eriyorum", src: "Rafat Hasanlı - Eriyorum (320 kbps).mp3" }
];
let currentSongIndex = 0;

function openMusicPlayerModal(){
  document.getElementById("musicPlayerModalBackdrop").classList.remove("hidden");
  document.getElementById("controlMenuDropdown").classList.add("hidden-menu");
  loadPlaylistFromStorage();
}

function closeMusicPlayerModal(){
  document.getElementById("musicPlayerModalBackdrop").classList.add("hidden");
}

async function handleNewMusicUpload(e){
  const file = e.target.files && e.target.files[0];
  if(!file) return;

  const reader = new FileReader();
  reader.onload = async function(event){
    const base64Audio = event.target.result;
    const newSong = {
      id: "song_" + Date.now(),
      name: file.name.replace(/\.[^/.]+$/, ""),
      src: base64Audio
    };

    playlist.push(newSong);
    savePlaylistToStorage();
    renderPlaylistUI();
    
    currentSongIndex = playlist.length - 1;
    playSongAtIndex(currentSongIndex);
  };
  reader.readAsDataURL(file);
}

function savePlaylistToStorage(){
  try{
    // LocalStorage'a kalıcı olarak kaydet (Çık gir yapınca gitmesin diye)
    localStorage.setItem("sevgilim_custom_playlist", JSON.stringify(playlist));
    
    // Firebase bulutuna da yedekle
    fetch(`${FIREBASE_DB_URL.replace(/\/+$/, "")}/shared_playlist.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(playlist)
    });
  }catch(_e){}
}

async function loadPlaylistFromStorage(){
  try{
    // Önce Firebase'den dene
    const res = await fetch(`${FIREBASE_DB_URL.replace(/\/+$/, "")}/shared_playlist.json`);
    const data = await res.json();
    if(data && Array.isArray(data) && data.length > 0){
      playlist = data;
    } else {
      // Firebase'de yoksa LocalStorage'dan al
      const local = localStorage.getItem("sevgilim_custom_playlist");
      if(local) playlist = JSON.parse(local);
    }
  }catch(_e){
    // Hata durumunda LocalStorage'a başvur
    const local = localStorage.getItem("sevgilim_custom_playlist");
    if(local) playlist = JSON.parse(local);
  }
  renderPlaylistUI();
}

function renderPlaylistUI(){
  const container = document.getElementById("playlistContainer");
  if(!container) return;
  container.innerHTML = "";

  playlist.forEach((song, idx) => {
    const item = document.createElement("div");
    item.style.display = "flex";
    item.style.justifyContent = "space-between";
    item.style.alignItems = "center";
    item.style.padding = "8px 12px";
    item.style.background = idx === currentSongIndex ? "rgba(255,95,157,0.25)" : "rgba(255,255,255,0.05)";
    item.style.border = idx === currentSongIndex ? "1px solid var(--accent)" : "1px solid rgba(255,255,255,0.1)";
    item.style.borderRadius = "10px";

    const title = document.createElement("span");
    title.style.fontSize = "13.5px";
    title.style.color = idx === currentSongIndex ? "#ff9bc8" : "#fff";
    title.style.fontWeight = idx === currentSongIndex ? "700" : "500";
    title.innerText = `${idx + 1}. ${song.name}`;

    const playBtn = document.createElement("button");
    playBtn.type = "button";
    playBtn.className = "note-del-btn";
    playBtn.innerText = idx === currentSongIndex && !music.paused ? "Çalıyor 🎶" : "Çal ▶️";
    playBtn.onclick = () => {
      currentSongIndex = idx;
      playSongAtIndex(idx);
    };

    item.appendChild(title);
    item.appendChild(playBtn);
    container.appendChild(item);
  });
}

function playSongAtIndex(idx){
  if(idx < 0 || idx >= playlist.length) return;
  const song = playlist[idx];
  music.src = song.src;
  music.play().then(() => {
    syncMusicUI();
    document.getElementById("playerSongTitle").innerText = song.name;
    document.getElementById("playerPlayPauseBtn").innerText = "⏸️ Durdur";
    renderPlaylistUI();
  }).catch(() => {});
}

function playNextSong(){
  currentSongIndex = (currentSongIndex + 1) % playlist.length;
  playSongAtIndex(currentSongIndex);
}

function playPrevSong(){
  currentSongIndex = (currentSongIndex - 1 + playlist.length) % playlist.length;
  playSongAtIndex(currentSongIndex);
}

// Sayfa açıldığında kayıtlı listeyi hafızadan yükle
loadPlaylistFromStorage();