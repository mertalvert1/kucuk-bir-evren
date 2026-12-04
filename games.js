/* ==========================================
   OYUN & MODAL PENCERE YÖNETİMİ (games.js)
   ========================================== */

let activeGameWindow = null;

function openGameModalBase(titleText, bodyId){
  document.getElementById("gameWindowTitle").innerText = titleText;
  ["hockeyWindowBody", "triviaWindowBody", "hangmanWindowBody", "memoryWindowBody", "sosWindowBody"].forEach((id) => {
    document.getElementById(id).classList.add("hidden");
  });
  document.getElementById(bodyId).classList.remove("hidden");
  document.getElementById("gameWindowBackdrop").classList.remove("hidden");
  const menu = document.getElementById("controlMenuDropdown");
  if(menu) menu.classList.add("hidden-menu");
  document.body.style.overflow = "hidden";
}

function closeGameWindow(){
  document.getElementById("gameWindowBackdrop").classList.add("hidden");
  document.body.style.overflow = "";
  activeGameWindow = null;

  if(hockeyLoopId){
    cancelAnimationFrame(hockeyLoopId);
    hockeyLoopId = null;
  }
  stopHockeyLiveSync();
  stopTriviaLiveSync();
  stopHangmanLiveSync();
  stopMemoryLiveSync();
  stopSosLiveSync();
}

function handleBackdropClick(e){
  if(e.target.id === "gameWindowBackdrop") closeGameWindow();
}

function openHockeyWindow(){
  activeGameWindow = "hockey";
  openGameModalBase("🏒 Buz Hokeyi", "hockeyWindowBody");
  resetHockeyGame();
  startHockeyLoop();
}

function openTriviaWindow(){
  activeGameWindow = "trivia";
  openGameModalBase("🧠 Bilgi Yarışı", "triviaWindowBody");
  syncTriviaClock();
  const poolEl = document.getElementById("triviaPoolSizeEl");
  if(poolEl) poolEl.innerText = String(TRIVIA_POOL.length);
}

function openHangmanWindow(){
  activeGameWindow = "hangman";
  openGameModalBase("🪢 Adam Asmaca", "hangmanWindowBody");
  resetHangmanGame();
}

function openMemoryWindow(){
  activeGameWindow = "memory";
  openGameModalBase("🧩 Hafıza Kapışması", "memoryWindowBody");
  startMemoryGame();
}

function openSosWindow(){
  activeGameWindow = "sos";
  openGameModalBase("⭕ SOS Mega Strateji", "sosWindowBody");
  startSosGame();
}

/* ==========================================
   1. BUZ HOKEYİ (BOT + 2P + 2 TELEFON CANLI ODA)
   ========================================== */
const hkCanvas = document.getElementById("hockeyCanvas");
const hkCtx = hkCanvas ? hkCanvas.getContext("2d") : null;

let hkMode = "bot";
let hkBotDiff = "medium";
let hkScoreTop = 0;
let hkScoreBottom = 0;
let hockeyLoopId = null;
let hkGameOver = false;

let hkLiveRoomCode = "";
let hkLiveSide = "blue";
let hkLivePollTimer = null;
let hkLiveSyncTimer = null;

const HK_W = 400;
const HK_H = 540;
const GOAL_W = 148;
const GOAL_X1 = (HK_W - GOAL_W) / 2;
const GOAL_X2 = (HK_W + GOAL_W) / 2;

const puck = { x: HK_W / 2, y: HK_H / 2, vx: 0, vy: 0, r: 15 };
const pBottom = { x: HK_W / 2, y: HK_H - 70, prevX: HK_W / 2, prevY: HK_H - 70, vx: 0, vy: 0, r: 27 };
const pTop = { x: HK_W / 2, y: 70, prevX: HK_W / 2, prevY: 70, vx: 0, vy: 0, r: 27 };

function hockeyRoomUrl(code){
  return `${FIREBASE_DB_URL.replace(/\/+$/, "")}/hockey_rooms/${encodeURIComponent(code)}.json`;
}

function stopHockeyLiveSync(){
  if(hkLivePollTimer){ clearInterval(hkLivePollTimer); hkLivePollTimer = null; }
  if(hkLiveSyncTimer){ clearInterval(hkLiveSyncTimer); hkLiveSyncTimer = null; }
}

function selectHockeyLiveSide(side){
  hkLiveSide = side;
  document.getElementById("hkSideBlueBtn").classList.toggle("active-mode", side === "blue");
  document.getElementById("hkSidePinkBtn").classList.toggle("active-mode", side === "pink");
}

function setHockeyMode(mode){
  hkMode = mode;
  document.getElementById("modeBotBtn").classList.toggle("active-mode", mode === "bot");
  document.getElementById("mode2pBtn").classList.toggle("active-mode", mode === "2p");
  document.getElementById("modeLiveBtn").classList.toggle("active-mode", mode === "live");
  document.getElementById("botDiffRow").style.display = mode === "bot" ? "flex" : "none";
  document.getElementById("hockeyLivePanel").classList.toggle("hidden", mode !== "live");

  if(mode !== "live") stopHockeyLiveSync();

  const guide = document.getElementById("hkGuideText");
  if(mode === "bot"){
    guide.innerText = "👆 Sahada parmağını kaydırarak alttaki vurucuyu hareket ettir.";
  }else if(mode === "2p"){
    guide.innerText = "👥 Üst yarı Pembe (İlayda), alt yarı Mavi (Mert) — iki parmakla aynı anda!";
  }else{
    guide.innerText = "📱 Mavi (Host) alt sahayı, Pembe üst sahayı kendi telefonundan yönetir!";
  }
  resetHockeyGame();
}

function setBotDifficulty(diff){
  hkBotDiff = diff;
  document.getElementById("diffEasy").classList.toggle("active-mode", diff === "easy");
  document.getElementById("diffMed").classList.toggle("active-mode", diff === "medium");
  document.getElementById("diffHard").classList.toggle("active-mode", diff === "hard");
}

function resetPuck(towardTop){
  puck.x = HK_W / 2;
  puck.y = HK_H / 2;
  const angle = (Math.random() * 0.75 - 0.375);
  const speed = 5.4;
  puck.vx = Math.sin(angle) * speed;
  puck.vy = (towardTop ? -1 : 1) * Math.cos(angle) * speed;
}

function updateHockeyScoreboard(){
  const topName = hkMode === "bot" ? "🤖 Bot" : "💖 İlayda";
  const botName = hkMode === "bot" ? "💙 Sen" : "💙 Mert";
  document.getElementById("hkLabelTop").innerHTML = `${topName}: <b id="hkScoreTop">${hkScoreTop}</b>`;
  document.getElementById("hkLabelBottom").innerHTML = `${botName}: <b id="hkScoreBottom">${hkScoreBottom}</b>`;
}

async function joinHockeyLiveRoom(){
  const code = (document.getElementById("hkRoomCodeInput").value || "").trim().replace(/[^a-zA-Z0-9_-]/g, "");
  if(!code){
    document.getElementById("hkLiveStatusText").innerText = "Önce oda kodu yaz (örn: 2703).";
    return;
  }
  hkLiveRoomCode = code;
  document.getElementById("hkLiveStatusText").innerText = "Canlı hokey odasına bağlanılıyor...";

  try{
    let res = await fetch(hockeyRoomUrl(code));
    let data = await res.json();
    if(!data || hkLiveSide === "blue"){
      resetPuck(Math.random() > 0.5);
      data = {
        puckX: puck.x, puckY: puck.y, puckVx: puck.vx, puckVy: puck.vy,
        blueX: pBottom.x, blueY: pBottom.y,
        pinkX: pTop.x, pinkY: pTop.y,
        scoreBlue: 0, scorePink: 0,
        updatedAt: Date.now()
      };
      await fetch(hockeyRoomUrl(code), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
    }

    stopHockeyLiveSync();
    document.getElementById("hkLiveStatusText").innerText = `Oda: ${code} · Tarafın: ${hkLiveSide === "blue" ? "💙 Mavi (Host)" : "💖 Pembe"}`;

    hkLiveSyncTimer = setInterval(async () => {
      if(hkMode !== "live" || !hkLiveRoomCode) return;
      try{
        if(hkLiveSide === "blue"){
          await fetch(hockeyRoomUrl(hkLiveRoomCode), {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              puckX: Math.round(puck.x * 10) / 10,
              puckY: Math.round(puck.y * 10) / 10,
              blueX: Math.round(pBottom.x * 10) / 10,
              blueY: Math.round(pBottom.y * 10) / 10,
              scoreBlue: hkScoreBottom,
              scorePink: hkScoreTop
            })
          });
        }else{
          await fetch(hockeyRoomUrl(hkLiveRoomCode), {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              pinkX: Math.round(pTop.x * 10) / 10,
              pinkY: Math.round(pTop.y * 10) / 10
            })
          });
        }
      }catch(_e){}
    }, 110);

    hkLivePollTimer = setInterval(async () => {
      if(hkMode !== "live" || !hkLiveRoomCode) return;
      try{
        const r = await fetch(hockeyRoomUrl(hkLiveRoomCode));
        const d = await r.json();
        if(!d) return;
        if(hkLiveSide === "blue"){
          if(typeof d.pinkX === "number") pTop.x = d.pinkX;
          if(typeof d.pinkY === "number") pTop.y = d.pinkY;
        }else{
          if(typeof d.blueX === "number") pBottom.x = d.blueX;
          if(typeof d.blueY === "number") pBottom.y = d.blueY;
          if(typeof d.puckX === "number") puck.x = d.puckX;
          if(typeof d.puckY === "number") puck.y = d.puckY;
          if(typeof d.scoreBlue === "number" && typeof d.scorePink === "number"){
            hkScoreBottom = d.scoreBlue;
            hkScoreTop = d.scorePink;
            updateHockeyScoreboard();
          }
        }
      }catch(_e){}
    }, 110);
  }catch(_e){
    document.getElementById("hkLiveStatusText").innerText = "Bağlantı hatası.";
  }
}

function resetHockeyGame(){
  hkScoreTop = 0;
  hkScoreBottom = 0;
  hkGameOver = false;
  pBottom.x = HK_W / 2; pBottom.y = HK_H - 70;
  pTop.x = HK_W / 2; pTop.y = 70;
  document.getElementById("hkWinnerBanner").classList.add("hidden");
  document.getElementById("hkStatusBanner").innerText = "Hedef: 5 Gol";
  updateHockeyScoreboard();
  resetPuck(Math.random() > 0.5);
}

function clampPaddle(pad, isBottomSide){
  pad.x = Math.max(pad.r + 8, Math.min(HK_W - pad.r - 8, pad.x));
  if(isBottomSide){
    pad.y = Math.max(HK_H / 2 + pad.r + 4, Math.min(HK_H - pad.r - 8, pad.y));
  }else{
    pad.y = Math.max(pad.r + 8, Math.min(HK_H / 2 - pad.r - 4, pad.y));
  }
}

function handleHockeyPointer(clientX, clientY){
  if(!hkCanvas || hkGameOver) return;
  const rect = hkCanvas.getBoundingClientRect();
  const x = (clientX - rect.left) * (HK_W / rect.width);
  const y = (clientY - rect.top) * (HK_H / rect.height);

  if(hkMode === "live"){
    if(hkLiveSide === "blue"){
      pBottom.x = x; pBottom.y = y;
      clampPaddle(pBottom, true);
    }else{
      pTop.x = x; pTop.y = y;
      clampPaddle(pTop, false);
    }
    return;
  }

  if(hkMode === "2p"){
    if(y >= HK_H / 2){
      pBottom.x = x; pBottom.y = y;
      clampPaddle(pBottom, true);
    }else{
      pTop.x = x; pTop.y = y;
      clampPaddle(pTop, false);
    }
  }else{
    pBottom.x = x; pBottom.y = y;
    clampPaddle(pBottom, true);
  }
}

if(hkCanvas){
  hkCanvas.addEventListener("mousemove", (e) => {
    if(e.buttons === 1 || hkMode === "bot") handleHockeyPointer(e.clientX, e.clientY);
  });
  hkCanvas.addEventListener("touchstart", (e) => {
    e.preventDefault();
    for(const t of e.touches) handleHockeyPointer(t.clientX, t.clientY);
  }, { passive: false });
  hkCanvas.addEventListener("touchmove", (e) => {
    e.preventDefault();
    for(const t of e.touches) handleHockeyPointer(t.clientX, t.clientY);
  }, { passive: false });
}

function resolvePaddlePuckCollision(pad){
  const dx = puck.x - pad.x;
  const dy = puck.y - pad.y;
  const dist = Math.hypot(dx, dy);
  const minDist = puck.r + pad.r;
  if(dist < minDist && dist > 0.001){
    const nx = dx / dist;
    const ny = dy / dist;
    puck.x = pad.x + nx * (minDist + 1);
    puck.y = pad.y + ny * (minDist + 1);

    const relVx = puck.vx - pad.vx;
    const relVy = puck.vy - pad.vy;
    const sepVel = relVx * nx + relVy * ny;
    if(sepVel < 0){
      puck.vx -= 1.85 * sepVel * nx;
      puck.vy -= 1.85 * sepVel * ny;
    }
    puck.vx += pad.vx * 0.45;
    puck.vy += pad.vy * 0.45;

    const spd = Math.hypot(puck.vx, puck.vy);
    const maxSpd = 12.8;
    const minSpd = 5.0;
    if(spd > maxSpd){
      puck.vx = (puck.vx / spd) * maxSpd;
      puck.vy = (puck.vy / spd) * maxSpd;
    }else if(spd < minSpd){
      puck.vx = (puck.vx / (spd || 1)) * minSpd;
      puck.vy = (puck.vy / (spd || 1)) * minSpd;
    }
  }
}

function updateHockeyPhysics(){
  if(hkGameOver) return;

  pBottom.vx = pBottom.x - pBottom.prevX;
  pBottom.vy = pBottom.y - pBottom.prevY;
  pBottom.prevX = pBottom.x;
  pBottom.prevY = pBottom.y;

  if(hkMode === "bot"){
    const botSpeed = hkBotDiff === "easy" ? 3.2 : (hkBotDiff === "hard" ? 6.6 : 4.7);
    let targetX = HK_W / 2;
    let targetY = 66;
    if(puck.y < HK_H * 0.56){
      targetX = puck.x;
      targetY = Math.min(HK_H / 2 - pTop.r - 10, Math.max(40, puck.y - 12));
    }
    const dx = targetX - pTop.x;
    const dy = targetY - pTop.y;
    const d = Math.hypot(dx, dy);
    if(d > 1){
      pTop.x += (dx / d) * Math.min(botSpeed, d);
      pTop.y += (dy / d) * Math.min(botSpeed, d);
    }
    clampPaddle(pTop, false);
  }

  pTop.vx = pTop.x - pTop.prevX;
  pTop.vy = pTop.y - pTop.prevY;
  pTop.prevX = pTop.x;
  pTop.prevY = pTop.y;

  if(hkMode === "live" && hkLiveSide === "pink") return;

  puck.x += puck.vx;
  puck.y += puck.vy;
  puck.vx *= 0.996;
  puck.vy *= 0.996;

  if(puck.x - puck.r < 8){
    puck.x = 8 + puck.r;
    puck.vx = Math.abs(puck.vx);
  }else if(puck.x + puck.r > HK_W - 8){
    puck.x = HK_W - 8 - puck.r;
    puck.vx = -Math.abs(puck.vx);
  }

  const inGoalX = puck.x > GOAL_X1 + 8 && puck.x < GOAL_X2 - 8;
  if(puck.y - puck.r < 8){
    if(inGoalX){
      hkScoreBottom++;
      updateHockeyScoreboard();
      if(hkScoreBottom >= 5){
        hkGameOver = true;
        const winText = hkMode === "bot" ? "🏆 Tebrikler! Botu 5 Golle Yendin!" : "🏆 💙 Mavi (Mert) 5 Golle Kazandı!";
        const b = document.getElementById("hkWinnerBanner");
        b.innerText = winText;
        b.classList.remove("hidden");
        triggerFireworks(7);
        spawnConfetti(30);
        return;
      }
      resetPuck(true);
      return;
    }else{
      puck.y = 8 + puck.r;
      puck.vy = Math.abs(puck.vy);
    }
  }else if(puck.y + puck.r > HK_H - 8){
    if(inGoalX){
      hkScoreTop++;
      updateHockeyScoreboard();
      if(hkScoreTop >= 5){
        hkGameOver = true;
        const winText = hkMode === "bot" ? "🤖 Bot 5 Golle Kazandı! Rövanşa Bas!" : "🏆 💖 Pembe (İlayda) 5 Golle Kazandı!";
        const b = document.getElementById("hkWinnerBanner");
        b.innerText = winText;
        b.classList.remove("hidden");
        triggerFireworks(7);
        spawnConfetti(30);
        return;
      }
      resetPuck(false);
      return;
    }else{
      puck.y = HK_H - 8 - puck.r;
      puck.vy = -Math.abs(puck.vy);
    }
  }

  resolvePaddlePuckCollision(pBottom);
  resolvePaddlePuckCollision(pTop);
}

function drawHockeyRink(){
  if(!hkCtx) return;
  hkCtx.clearRect(0, 0, HK_W, HK_H);

  hkCtx.fillStyle = "#081229";
  hkCtx.fillRect(0, 0, HK_W, HK_H);

  hkCtx.strokeStyle = "rgba(0, 187, 249, 0.55)";
  hkCtx.lineWidth = 4;
  hkCtx.strokeRect(6, 6, HK_W - 12, HK_H - 12);

  hkCtx.strokeStyle = "rgba(255, 95, 157, 0.35)";
  hkCtx.lineWidth = 2;
  hkCtx.beginPath();
  hkCtx.moveTo(8, HK_H / 2);
  hkCtx.lineTo(HK_W - 8, HK_H / 2);
  hkCtx.stroke();

  hkCtx.beginPath();
  hkCtx.arc(HK_W / 2, HK_H / 2, 54, 0, Math.PI * 2);
  hkCtx.stroke();

  hkCtx.fillStyle = "rgba(255, 95, 157, 0.25)";
  hkCtx.fillRect(GOAL_X1, 2, GOAL_W, 10);
  hkCtx.fillStyle = "rgba(0, 187, 249, 0.25)";
  hkCtx.fillRect(GOAL_X1, HK_H - 12, GOAL_W, 10);

  hkCtx.beginPath();
  hkCtx.arc(pTop.x, pTop.y, pTop.r, 0, Math.PI * 2);
  hkCtx.fillStyle = "#ff5f9d";
  hkCtx.fill();
  hkCtx.lineWidth = 3;
  hkCtx.strokeStyle = "#ffd6e7";
  hkCtx.stroke();

  hkCtx.beginPath();
  hkCtx.arc(pBottom.x, pBottom.y, pBottom.r, 0, Math.PI * 2);
  hkCtx.fillStyle = "#00bbf9";
  hkCtx.fill();
  hkCtx.lineWidth = 3;
  hkCtx.strokeStyle = "#caf0f8";
  hkCtx.stroke();

  hkCtx.beginPath();
  hkCtx.arc(puck.x, puck.y, puck.r, 0, Math.PI * 2);
  hkCtx.fillStyle = "#ffd166";
  hkCtx.fill();
  hkCtx.lineWidth = 2;
  hkCtx.strokeStyle = "#ffffff";
  hkCtx.stroke();
}

function startHockeyLoop(){
  if(hockeyLoopId) cancelAnimationFrame(hockeyLoopId);
  function step(){
    if(activeGameWindow !== "hockey") return;
    updateHockeyPhysics();
    drawHockeyRink();
    hockeyLoopId = requestAnimationFrame(step);
  }
  hockeyLoopId = requestAnimationFrame(step);
}

/* ==========================================
   2. MEGA BİLGİ YARIŞI (GENİŞ SORU HAVUZU + CANLI ODA)
   ========================================== */
const TRIVIA_POOL = [
  { cat: "Coğrafya", q: "Türkiye'nin yüzölçümü bakımından en büyük ili hangisidir?", opts: ["Ankara", "Konya", "Sivas", "Erzurum"], ans: 1 },
  { cat: "Uzay & Bilim", q: "Güneş Sistemi'ndeki en büyük gezegen hangisidir?", opts: ["Satürn", "Neptün", "Jüpiter", "Uranüs"], ans: 2 },
  { cat: "Genel Kültür", q: "İstiklal Marşı'nın bestecisi kimdir?", opts: ["Osman Zeki Üngör", "Mehmet Akif Ersoy", "Cemal Reşit Rey", "Itri"], ans: 0 },
  { cat: "Tarih", q: "İstanbul hangi yıl fethedilmiştir?", opts: ["1451", "1453", "1461", "1481"], ans: 1 },
  { cat: "Doğa", q: "Dünyanın en hızlı kara hayvanı hangisidir?", opts: ["Aslan", "Çita", "Ceylan", "Kanguru"], ans: 1 },
  { cat: "Coğrafya", q: "Japonya'nın başkenti hangi şehirdir?", opts: ["Osaka", "Kyoto", "Tokyo", "Seul"], ans: 2 },
  { cat: "Bilim", q: "Suyun deniz seviyesinde kaynama sıcaklığı kaç derecedir?", opts: ["90°C", "95°C", "100°C", "110°C"], ans: 2 },
  { cat: "Sanat", q: "Mona Lisa tablosu hangi ünlü ressama aittir?", opts: ["Picasso", "Van Gogh", "Leonardo da Vinci", "Michelangelo"], ans: 2 },
  { cat: "Spor", q: "Bir futbol maçında sahada bir takımdan kaç oyuncu bulunur?", opts: ["9", "10", "11", "12"], ans: 2 },
  { cat: "Genel Kültür", q: "Bir yılda toplam kaç hafta vardır?", opts: ["48", "50", "52", "54"], ans: 2 },
  { cat: "Coğrafya", q: "Dünyanın en uzun nehri hangisidir?", opts: ["Amazon", "Nil", "Mississippi", "Tuna"], ans: 1 },
  { cat: "Bilim", q: "İnsan vücudundaki en büyük organ hangisidir?", opts: ["Karaciğer", "Akciğer", "Deri", "Kalp"], ans: 2 },
  { cat: "Edebiyat", q: "Küçük Prens kitabının yazarı kimdir?", opts: ["Victor Hugo", "Antoine de Saint-Exupéry", "Jules Verne", "Albert Camus"], ans: 1 },
  { cat: "Coğrafya", q: "Türkiye kaç coğrafi bölgeye ayrılır?", opts: ["5", "6", "7", "8"], ans: 2 },
  { cat: "Uzay", q: "Kızıl Gezegen olarak bilinen gezegen hangisidir?", opts: ["Venüs", "Mars", "Merkür", "Jüpiter"], ans: 1 },
  { cat: "Teknoloji", q: "HTML açılımında 'H' harfi neyi ifade eder?", opts: ["High", "Hyper", "Home", "Host"], ans: 1 },
  { cat: "Doğa", q: "Bal arılarının kaç gözü vardır?", opts: ["2", "3", "4", "5"], ans: 3 },
  { cat: "Tarih", q: "Cumhuriyet hangi tarihte ilan edilmiştir?", opts: ["19 Mayıs 1919", "23 Nisan 1920", "30 Ağustos 1922", "29 Ekim 1923"], ans: 3 },
  { cat: "Müzik", q: "Standart bir piyanoda kaç tuş vardır?", opts: ["76", "82", "88", "92"], ans: 2 },
  { cat: "Coğrafya", q: "Eyfel Kulesi hangi şehirdedir?", opts: ["Londra", "Roma", "Madrid", "Paris"], ans: 3 },
  { cat: "Bilim", q: "Periyodik tabloda 'O' simgesi hangi elementi gösterir?", opts: ["Altın", "Osmiyum", "Oksijen", "Oganesson"], ans: 2 },
  { cat: "Genel Kültür", q: "Satranç tahtasında toplam kaç kare vardır?", opts: ["48", "56", "64", "72"], ans: 2 },
  { cat: "Doğa", q: "Dünyanın en yüksek dağı hangisidir?", opts: ["K2", "Everest", "Ağrı Dağı", "Kilimanjaro"], ans: 1 },
  { cat: "Sinema", q: "Yüzüklerin Efendisi serisi hangi ülkede çekilmiştir?", opts: ["İzlanda", "İskoçya", "Yeni Zelanda", "Norveç"], ans: 2 },
  { cat: "Bilim", q: "Işık saniyede yaklaşık kaç kilometre yol alır?", opts: ["30.000 km", "150.000 km", "300.000 km", "1.000.000 km"], ans: 2 },
  { cat: "Coğrafya", q: "İtalya'nın başkenti neresidir?", opts: ["Milano", "Venedik", "Napoli", "Roma"], ans: 3 },
  { cat: "Tarih", q: "İlk çağ yazısı olan çivi yazısını kimler bulmuştur?", opts: ["Mısırlılar", "Sümerler", "Hititler", "Babiller"], ans: 1 },
  { cat: "Genel Kültür", q: "Gökkuşağında kaç ana renk sayılır?", opts: ["5", "6", "7", "8"], ans: 2 },
  { cat: "Spor", q: "Olimpiyat halkaları kaç tanedir?", opts: ["4", "5", "6", "7"], ans: 1 },
  { cat: "Doğa", q: "Hangi hayvan ayakta uyuyabilir?", opts: ["Kedi", "At", "Ayı", "Tilki"], ans: 1 }
];

let triviaMode = "solo";
let triviaScore = 0;
let triviaTimerId = null;
let triviaRemainingSec = 120;
let triviaDeck = [];
let triviaIndex = 0;
let triviaRunning = false;

let liveRoomCode = "";
let liveSide = "blue";
let livePollTimer = null;
let liveLocalClockTimer = null;
let liveRoomEndTs = 0;
let liveBlueScore = 0;
let livePinkScore = 0;
let liveQuestionSeq = [];
let liveQuestionCursor = 0;
let liveFinishedShown = false;

function triviaRoomUrl(code){
  return `${FIREBASE_DB_URL.replace(/\/+$/, "")}/trivia_rooms/${encodeURIComponent(code)}.json`;
}

function stopTriviaLiveSync(){
  if(livePollTimer){ clearInterval(livePollTimer); livePollTimer = null; }
  if(liveLocalClockTimer){ clearInterval(liveLocalClockTimer); liveLocalClockTimer = null; }
}

function setTriviaMode(mode){
  triviaMode = mode;
  document.getElementById("triviaSoloBtn").classList.toggle("active-mode", mode === "solo");
  document.getElementById("triviaLiveBtn").classList.toggle("active-mode", mode === "live");
  document.getElementById("triviaSoloPanel").classList.toggle("hidden", mode !== "solo");
  document.getElementById("triviaLivePanel").classList.toggle("hidden", mode !== "live");
  document.getElementById("triviaStartBtn").style.display = mode === "solo" ? "inline-block" : "none";
  document.getElementById("triviaWinnerBanner").classList.add("hidden");

  if(triviaTimerId){ clearInterval(triviaTimerId); triviaTimerId = null; }
  stopTriviaLiveSync();
  triviaRunning = false;

  if(mode === "solo"){
    syncTriviaClock();
    document.getElementById("triviaQuestionEl").innerText = "\"Yarışı Başlat\" butonuna bas ve süreli bilgi yarışına başla!";
    document.getElementById("triviaOptsEl").innerHTML = "";
  }else{
    document.getElementById("triviaQuestionEl").innerText = "Aynı oda kodunu yazıp 💙 Mavi ve 💖 Pembe olarak bağlanın!";
    document.getElementById("triviaOptsEl").innerHTML = "";
  }
}

function syncTriviaClock(){
  const val = Number(document.getElementById("triviaSecSelect").value || 120);
  triviaRemainingSec = val;
  document.getElementById("triviaClockEl").innerText = val >= 9999 ? "⏱️ ∞" : `⏱️ ${formatClock(val)}`;
}

function buildShuffledIndices(len){
  const arr = Array.from({ length: len }, (_, i) => i);
  for(let i = arr.length - 1; i > 0; i--){
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function startTriviaRace(){
  if(triviaMode !== "solo") return;
  triviaScore = 0;
  document.getElementById("triviaScoreEl").innerText = "0";
  document.getElementById("triviaWinnerBanner").classList.add("hidden");
  document.getElementById("triviaFbEl").innerText = "";

  triviaDeck = buildShuffledIndices(TRIVIA_POOL.length);
  triviaIndex = 0;
  triviaRunning = true;

  const selectedSec = Number(document.getElementById("triviaSecSelect").value || 120);
  triviaRemainingSec = selectedSec;
  if(triviaTimerId) clearInterval(triviaTimerId);

  if(selectedSec < 9999){
    document.getElementById("triviaClockEl").innerText = `⏱️ ${formatClock(triviaRemainingSec)}`;
    triviaTimerId = setInterval(() => {
      triviaRemainingSec--;
      document.getElementById("triviaClockEl").innerText = `⏱️ ${formatClock(triviaRemainingSec)}`;
      if(triviaRemainingSec <= 0){
        clearInterval(triviaTimerId);
        triviaTimerId = null;
        triviaRunning = false;
        document.getElementById("triviaOptsEl").innerHTML = "";
        const b = document.getElementById("triviaWinnerBanner");
        b.innerText = `⏰ Süre Doldu! Toplam Doğru Sayın: ${triviaScore} ⭐`;
        b.classList.remove("hidden");
        triggerFireworks(6);
        spawnConfetti(26);
      }
    }, 1000);
  }

  renderSoloTriviaQuestion();
}

function renderSoloTriviaQuestion(){
  if(!triviaRunning) return;
  if(triviaIndex >= triviaDeck.length){
    triviaDeck = buildShuffledIndices(TRIVIA_POOL.length);
    triviaIndex = 0;
  }
  const item = TRIVIA_POOL[triviaDeck[triviaIndex]];
  document.getElementById("triviaCatBadge").innerText = `Kategori: ${item.cat}`;
  document.getElementById("triviaQuestionEl").innerText = item.q;
  const optsEl = document.getElementById("triviaOptsEl");
  optsEl.innerHTML = "";

  item.opts.forEach((opt, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "quiz-opt-btn";
    btn.innerText = opt;
    btn.onclick = () => {
      if(!triviaRunning) return;
      const fb = document.getElementById("triviaFbEl");
      if(idx === item.ans){
        triviaScore++;
        document.getElementById("triviaScoreEl").innerText = String(triviaScore);
        fb.style.color = "#80ed99";
        fb.innerText = "✅ Doğru cevap! Harikasın!";
      }else{
        fb.style.color = "#ff9bc8";
        fb.innerText = `❌ Yanlış! Doğrusu: ${item.opts[item.ans]}`;
      }
      triviaIndex++;
      setTimeout(() => {
        if(triviaRunning) renderSoloTriviaQuestion();
      }, 420);
    };
    optsEl.appendChild(btn);
  });
}

function selectLiveSide(side){
  liveSide = side;
  document.getElementById("liveSideBlueBtn").classList.toggle("active-mode", side === "blue");
  document.getElementById("liveSidePinkBtn").classList.toggle("active-mode", side === "pink");
}

async function joinTriviaLiveRoom(){
  const code = (document.getElementById("liveRoomCodeInput").value || "").trim().replace(/[^a-zA-Z0-9_-]/g, "");
  if(!code){
    document.getElementById("liveWaitBadge").innerText = "Önce oda kodu yaz!";
    return;
  }
  liveRoomCode = code;
  liveFinishedShown = false;
  document.getElementById("triviaWinnerBanner").classList.add("hidden");
  document.getElementById("liveWaitBadge").innerText = "Odaya bağlanılıyor...";

  try{
    let res = await fetch(triviaRoomUrl(code));
    let data = await res.json();
    const dur = Number(document.getElementById("liveDurationSelect").value || 90);
    if(!data){
      data = {
        seq: buildShuffledIndices(TRIVIA_POOL.length),
        endTs: Date.now() + dur * 1000,
        blueScore: 0,
        pinkScore: 0
      };
      await fetch(triviaRoomUrl(code), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
    }

    liveQuestionSeq = data.seq || buildShuffledIndices(TRIVIA_POOL.length);
    liveRoomEndTs = data.endTs || (Date.now() + dur * 1000);
    liveQuestionCursor = 0;

    stopTriviaLiveSync();
    document.getElementById("liveWaitBadge").innerText = `Oda: ${code} (${liveSide === "blue" ? "💙 Mavi" : "💖 Pembe"})`;
    renderLiveTriviaQuestion();

    liveLocalClockTimer = setInterval(() => {
      const rem = Math.max(0, Math.ceil((liveRoomEndTs - Date.now()) / 1000));
      document.getElementById("liveClockEl").innerText = `⏱️ ${formatClock(rem)}`;
      if(rem <= 0 && !liveFinishedShown){
        liveFinishedShown = true;
        document.getElementById("triviaOptsEl").innerHTML = "";
        const b = document.getElementById("triviaWinnerBanner");
        let msg = `🤝 Berabere! (${liveBlueScore} - ${livePinkScore})`;
        if(liveBlueScore > livePinkScore) msg = `🏆 💙 Mavi Kazandı! (${liveBlueScore} - ${livePinkScore})`;
        else if(livePinkScore > liveBlueScore) msg = `🏆 💖 Pembe Kazandı! (${livePinkScore} - ${liveBlueScore})`;
        b.innerText = msg;
        b.classList.remove("hidden");
        triggerFireworks(8);
        spawnConfetti(32);
      }
    }, 300);

    livePollTimer = setInterval(async () => {
      if(!liveRoomCode || triviaMode !== "live") return;
      try{
        const r = await fetch(triviaRoomUrl(liveRoomCode));
        const d = await r.json();
        if(!d) return;
        liveBlueScore = Number(d.blueScore || 0);
        livePinkScore = Number(d.pinkScore || 0);
        document.getElementById("liveBlueScoreEl").innerText = String(liveBlueScore);
        document.getElementById("livePinkScoreEl").innerText = String(livePinkScore);
        if(d.endTs && d.endTs !== liveRoomEndTs){
          liveRoomEndTs = d.endTs;
          liveFinishedShown = false;
          liveQuestionSeq = d.seq || liveQuestionSeq;
          liveQuestionCursor = 0;
          document.getElementById("triviaWinnerBanner").classList.add("hidden");
          renderLiveTriviaQuestion();
        }
      }catch(_e){}
    }, 800);
  }catch(_e){
    document.getElementById("liveWaitBadge").innerText = "Bağlantı hatası.";
  }
}

async function restartTriviaLiveRoom(){
  if(!liveRoomCode) return;
  const dur = Number(document.getElementById("liveDurationSelect").value || 90);
  const newData = {
    seq: buildShuffledIndices(TRIVIA_POOL.length),
    endTs: Date.now() + dur * 1000,
    blueScore: 0,
    pinkScore: 0
  };
  await fetch(triviaRoomUrl(liveRoomCode), {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(newData)
  });
}

function renderLiveTriviaQuestion(){
  if(liveRoomEndTs <= Date.now()) return;
  const qIdx = liveQuestionSeq[liveQuestionCursor % liveQuestionSeq.length];
  const item = TRIVIA_POOL[qIdx];
  document.getElementById("triviaCatBadge").innerText = `Canlı Yarış · ${item.cat}`;
  document.getElementById("triviaQuestionEl").innerText = item.q;
  const optsEl = document.getElementById("triviaOptsEl");
  optsEl.innerHTML = "";

  item.opts.forEach((opt, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "quiz-opt-btn";
    btn.innerText = opt;
    btn.onclick = async () => {
      if(liveRoomEndTs <= Date.now()) return;
      const fb = document.getElementById("triviaFbEl");
      if(idx === item.ans){
        fb.style.color = "#80ed99";
        fb.innerText = "✅ +1 Puan!";
        if(liveSide === "blue"){
          liveBlueScore++;
          document.getElementById("liveBlueScoreEl").innerText = String(liveBlueScore);
          await fetch(triviaRoomUrl(liveRoomCode), {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ blueScore: liveBlueScore })
          });
        }else{
          livePinkScore++;
          document.getElementById("livePinkScoreEl").innerText = String(livePinkScore);
          await fetch(triviaRoomUrl(liveRoomCode), {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ pinkScore: livePinkScore })
          });
        }
      }else{
        fb.style.color = "#ff9bc8";
        fb.innerText = `❌ Doğrusu: ${item.opts[item.ans]}`;
      }
      liveQuestionCursor++;
      setTimeout(renderLiveTriviaQuestion, 350);
    };
    optsEl.appendChild(btn);
  });
}

/* ==========================================
   3. ADAM ASMACA (5 KATEGORİ + CANLI ODA)
   ========================================== */
const HANGMAN_WORDS = [
  { cat: "city", word: "İSTANBUL", hint: "İki kıtayı birleştiren büyülü şehir" },
  { cat: "city", word: "KAPADOKYA", hint: "Peri bacaları ve sıcak hava balonlarıyla ünlü bölge" },
  { cat: "city", word: "PARİS", hint: "Eyfel Kulesi ile bilinen romantik başkent" },
  { cat: "city", word: "TOKYO", hint: "Japonya'nın teknoloji dolu başkenti" },
  { cat: "city", word: "ANTALYA", hint: "Akdeniz'in turizm başkenti" },
  { cat: "nature", word: "KUTUP TİLKİSİ", hint: "Bembeyaz kürküyle karlarda yaşayan sevimli tilki" },
  { cat: "nature", word: "TAVŞAN", hint: "Uzun kulaklı, havuç seven sevimli dost" },
  { cat: "nature", word: "OKYANUS", hint: "Kıtaları birbirinden ayıran dev su kütlesi" },
  { cat: "nature", word: "YILDIZ KAYMASI", hint: "Gece gökyüzünde dilek tutturarak geçen ışık" },
  { cat: "nature", word: "KARDELEN", hint: "Karların arasından ilk açan cesur çiçek" },
  { cat: "sci", word: "SAMANYOLU", hint: "Güneş Sistemimizin içinde bulunduğu galaksi" },
  { cat: "sci", word: "TELESKOP", hint: "Uzak yıldızları ve gezegenleri gözlemleme aracı" },
  { cat: "sci", word: "ASTRONOT", hint: "Uzay yolculuğuna çıkan bilim insanı" },
  { cat: "sci", word: "YERÇEKİMİ", hint: "Bizi dünyaya bağlayan görünmez kuvvet" },
  { cat: "life", word: "SONSUZLUK", hint: "Hiç bitmeyecek olan sevginin süresi" },
  { cat: "life", word: "GÜLÜMSEME", hint: "Yüzüne en çok yakışan ifade" },
  { cat: "life", word: "KAHVE KEYFİ", hint: "Birlikte sohbet ederken içilen en güzel eşlikçi" },
  { cat: "life", word: "HAYALLERİMİZ", hint: "Birlikte kurduğumuz en güzel gelecek planları" }
];

const TR_ALPHABET = "ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ".split("");
let hmMode = "solo";
let hmCategory = "all";
let hmWord = "SONSUZLUK";
let hmHint = "";
let hmGuessed = [];
let hmLives = 6;
let hmScore = 0;

let hmLiveRoom = "";
let hmLiveSide = "blue";
let hmLivePoll = null;

function hangmanRoomUrl(code){
  return `${FIREBASE_DB_URL.replace(/\/+$/, "")}/hangman_rooms/${encodeURIComponent(code)}.json`;
}

function stopHangmanLiveSync(){
  if(hmLivePoll){ clearInterval(hmLivePoll); hmLivePoll = null; }
}

function setHangmanMode(mode){
  hmMode = mode;
  document.getElementById("hmModeSoloBtn").classList.toggle("active-mode", mode === "solo");
  document.getElementById("hmModeLiveBtn").classList.toggle("active-mode", mode === "live");
  document.getElementById("hangmanLivePanel").classList.toggle("hidden", mode !== "live");
  if(mode !== "live") stopHangmanLiveSync();
  resetHangmanGame();
}

function setHangmanCategory(cat){
  hmCategory = cat;
  ["hmCatAll", "hmCatCity", "hmCatNature", "hmCatSci", "hmCatLife"].forEach(id => {
    document.getElementById(id).classList.remove("active-mode");
  });
  const map = { all: "hmCatAll", city: "hmCatCity", nature: "hmCatNature", sci: "hmCatSci", life: "hmCatLife" };
  document.getElementById(map[cat]).classList.add("active-mode");
  const titles = { all: "Karışık", city: "Şehirler", nature: "Doğa", sci: "Bilim", life: "Duygu" };
  document.getElementById("hmCategoryTitleEl").innerText = `Kategori: ${titles[cat]}`;
  resetHangmanGame();
}

function pickHangmanWord(){
  const pool = hmCategory === "all" ? HANGMAN_WORDS : HANGMAN_WORDS.filter(x => x.cat === hmCategory);
  return pool[Math.floor(Math.random() * pool.length)];
}

function resetHangmanGame(){
  const item = pickHangmanWord();
  hmWord = item.word;
  hmHint = item.hint;
  hmGuessed = [];
  hmLives = 6;
  document.getElementById("hmWinnerBanner").classList.add("hidden");
  renderHangmanUI();
}

function selectHangmanLiveSide(side){
  hmLiveSide = side;
  document.getElementById("hmSideBlueBtn").classList.toggle("active-mode", side === "blue");
  document.getElementById("hmSidePinkBtn").classList.toggle("active-mode", side === "pink");
}

async function joinHangmanLiveRoom(){
  const code = (document.getElementById("hmRoomCodeInput").value || "").trim().replace(/[^a-zA-Z0-9_-]/g, "");
  if(!code){
    document.getElementById("hmLiveStatusText").innerText = "Önce oda kodu yaz!";
    return;
  }
  hmLiveRoom = code;
  try{
    let res = await fetch(hangmanRoomUrl(code));
    let data = await res.json();
    if(!data){
      const item = pickHangmanWord();
      data = { word: item.word, hint: item.hint, guessed: [], lives: 6, score: 0 };
      await fetch(hangmanRoomUrl(code), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
    }
    applyHangmanRoomState(data);
    document.getElementById("hmLiveStatusText").innerText = `Oda: ${code} · Bağlandı (${hmLiveSide === "blue" ? "💙 Mavi" : "💖 Pembe"})`;

    stopHangmanLiveSync();
    hmLivePoll = setInterval(async () => {
      if(hmMode !== "live" || !hmLiveRoom) return;
      try{
        const r = await fetch(hangmanRoomUrl(hmLiveRoom));
        const d = await r.json();
        if(d) applyHangmanRoomState(d);
      }catch(_e){}
    }, 900);
  }catch(_e){
    document.getElementById("hmLiveStatusText").innerText = "Bağlantı hatası.";
  }
}

async function nextHangmanWordLive(){
  if(!hmLiveRoom) return;
  const item = pickHangmanWord();
  const data = { word: item.word, hint: item.hint, guessed: [], lives: 6, score: hmScore };
  await fetch(hangmanRoomUrl(hmLiveRoom), {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  applyHangmanRoomState(data);
}

function applyHangmanRoomState(d){
  hmWord = d.word || "SONSUZLUK";
  hmHint = d.hint || "";
  hmGuessed = Array.isArray(d.guessed) ? d.guessed : [];
  hmLives = typeof d.lives === "number" ? d.lives : 6;
  hmScore = typeof d.score === "number" ? d.score : 0;
  renderHangmanUI();
}

async function handleHangmanGuess(letter){
  if(hmLives <= 0 || hmGuessed.includes(letter)) return;
  hmGuessed.push(letter);
  if(!hmWord.includes(letter)){
    hmLives = Math.max(0, hmLives - 1);
  }

  const allRevealed = hmWord.split("").every(ch => ch === " " || hmGuessed.includes(ch));
  if(allRevealed){
    hmScore += 10;
  }

  if(hmMode === "live" && hmLiveRoom){
    await fetch(hangmanRoomUrl(hmLiveRoom), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ guessed: hmGuessed, lives: hmLives, score: hmScore })
    });
  }
  renderHangmanUI();
}

function renderHangmanUI(){
  document.getElementById("hmLivesEl").innerText = String(hmLives);
  document.getElementById("hmScoreEl").innerText = String(hmScore);
  document.getElementById("hmHintEl").innerText = `💡 İpucu: ${hmHint}`;

  const slots = document.getElementById("hmWordSlots");
  slots.innerHTML = "";
  let allRevealed = true;

  hmWord.split("").forEach(ch => {
    const span = document.createElement("div");
    if(ch === " "){
      span.className = "hm-slot space-slot";
    }else{
      span.className = "hm-slot";
      if(hmGuessed.includes(ch) || hmLives <= 0){
        span.innerText = ch;
      }else{
        span.innerText = "_";
        allRevealed = false;
      }
    }
    slots.appendChild(span);
  });

  const kb = document.getElementById("hmKeyboard");
  kb.innerHTML = "";
  TR_ALPHABET.forEach(letter => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "hm-key";
    btn.innerText = letter;
    if(hmGuessed.includes(letter)){
      btn.disabled = true;
      btn.classList.add(hmWord.includes(letter) ? "used-ok" : "used-bad");
    }
    if(allRevealed || hmLives <= 0) btn.disabled = true;
    btn.onclick = () => handleHangmanGuess(letter);
    kb.appendChild(btn);
  });

  const banner = document.getElementById("hmWinnerBanner");
  if(allRevealed){
    banner.innerText = `🎉 Harika! Kelimeyi Bildin: ${hmWord} (+10 Puan)`;
    banner.classList.remove("hidden");
  }else if(hmLives <= 0){
    banner.innerText = `💔 Hak Bitti! Doğru Kelime: ${hmWord}`;
    banner.classList.remove("hidden");
  }else{
    banner.classList.add("hidden");
  }
}

/* ==========================================
   4. HAFIZA KAPIŞMASI (4x4 / 4x5 / 6x6 + CANLI ODA)
   ========================================== */
const MEM_ICONS = {
  love: ["❤️", "💖", "💍", "🌹", "💌", "🦊", "🐰", "✨", "🌙", "🥰", "🫶", "🍫", "🕯️", "🥂", "🧸", "🎀", "💘", "👑"],
  nature: ["🌸", "🌻", "🍀", "🦋", "🐢", "🐬", "🦊", "🐰", "🐼", "🐨", "🦁", "🌈", "🌊", "🏔️", "🍓", "🍒", "🌴", "🍁"],
  space: ["🚀", "🛸", "🪐", "🌙", "⭐", "☄️", "🌌", "🔭", "👽", "🛰️", "🌍", "🌞", "⚡", "🔮", "💎", "🧭", "🎯", "🏆"],
  mix: ["❤️", "🦊", "🐰", "🚀", "🌸", "💍", "🪐", "🍫", "🦋", "🌙", "🏆", "🍓", "🧸", "✨", "💎", "🌈", "🥂", "👑"]
};

let memMode = "solo";
let memSize = 20;
let memTheme = "love";
let memCards = [];
let memFlipped = [];
let memMatched = [];
let memTurn = "blue";
let memScoreBlue = 0;
let memScorePink = 0;
let memLock = false;

let memLiveRoom = "";
let memLiveSide = "blue";
let memLivePoll = null;

function memoryRoomUrl(code){
  return `${FIREBASE_DB_URL.replace(/\/+$/, "")}/memory_rooms/${encodeURIComponent(code)}.json`;
}

function stopMemoryLiveSync(){
  if(memLivePoll){ clearInterval(memLivePoll); memLivePoll = null; }
}

function setMemoryMode(mode){
  memMode = mode;
  document.getElementById("memModeSoloBtn").classList.toggle("active-mode", mode === "solo");
  document.getElementById("memModeLiveBtn").classList.toggle("active-mode", mode === "live");
  document.getElementById("memoryLivePanel").classList.toggle("hidden", mode !== "live");
  if(mode !== "live") stopMemoryLiveSync();
  startMemoryGame();
}

function setMemorySize(sz){
  memSize = sz;
  document.getElementById("memSize16").classList.toggle("active-mode", sz === 16);
  document.getElementById("memSize20").classList.toggle("active-mode", sz === 20);
  document.getElementById("memSize36").classList.toggle("active-mode", sz === 36);
  startMemoryGame();
}

function setMemoryTheme(th){
  memTheme = th;
  ["memThemeLove", "memThemeNature", "memThemeSpace", "memThemeMix"].forEach(id => {
    document.getElementById(id).classList.remove("active-mode");
  });
  const map = { love: "memThemeLove", nature: "memThemeNature", space: "memThemeSpace", mix: "memThemeMix" };
  document.getElementById(map[th]).classList.add("active-mode");
  startMemoryGame();
}

function buildMemoryDeck(){
  const pairs = memSize / 2;
  const pool = MEM_ICONS[memTheme] || MEM_ICONS.love;
  const selected = pool.slice(0, pairs);
  const deck = [...selected, ...selected];
  for(let i = deck.length - 1; i > 0; i--){
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function selectMemoryLiveSide(side){
  memLiveSide = side;
  document.getElementById("memSideBlueBtn").classList.toggle("active-mode", side === "blue");
  document.getElementById("memSidePinkBtn").classList.toggle("active-mode", side === "pink");
}

async function joinMemoryLiveRoom(){
  const code = (document.getElementById("memRoomCodeInput").value || "").trim().replace(/[^a-zA-Z0-9_-]/g, "");
  if(!code){
    document.getElementById("memLiveStatusText").innerText = "Önce oda kodu yaz!";
    return;
  }
  memLiveRoom = code;
  try{
    let res = await fetch(memoryRoomUrl(code));
    let data = await res.json();
    if(!data){
      data = {
        cards: buildMemoryDeck(),
        matched: [],
        flipped: [],
        turn: "blue",
        scoreBlue: 0,
        scorePink: 0
      };
      await fetch(memoryRoomUrl(code), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
    }
    applyMemoryState(data);
    document.getElementById("memLiveStatusText").innerText = `Oda: ${code} · Bağlandı (${memLiveSide === "blue" ? "💙 Mavi" : "💖 Pembe"})`;

    stopMemoryLiveSync();
    memLivePoll = setInterval(async () => {
      if(memMode !== "live" || !memLiveRoom) return;
      try{
        const r = await fetch(memoryRoomUrl(memLiveRoom));
        const d = await r.json();
        if(d && !memLock) applyMemoryState(d);
      }catch(_e){}
    }, 900);
  }catch(_e){
    document.getElementById("memLiveStatusText").innerText = "Bağlantı hatası.";
  }
}

function applyMemoryState(d){
  memCards = d.cards || [];
  memSize = memCards.length || 20;
  memMatched = Array.isArray(d.matched) ? d.matched : [];
  memFlipped = Array.isArray(d.flipped) ? d.flipped : [];
  memTurn = d.turn || "blue";
  memScoreBlue = Number(d.scoreBlue || 0);
  memScorePink = Number(d.scorePink || 0);
  renderMemoryGrid();
}

async function startMemoryGame(){
  memCards = buildMemoryDeck();
  memFlipped = [];
  memMatched = [];
  memTurn = "blue";
  memScoreBlue = 0;
  memScorePink = 0;
  memLock = false;
  document.getElementById("memWinnerBanner").classList.add("hidden");

  if(memMode === "live" && memLiveRoom){
    await fetch(memoryRoomUrl(memLiveRoom), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cards: memCards, matched: [], flipped: [], turn: "blue", scoreBlue: 0, scorePink: 0
      })
    });
  }
  renderMemoryGrid();
}

async function handleMemoryCardClick(idx){
  if(memLock || memMatched.includes(idx) || memFlipped.includes(idx)) return;
  if(memMode === "live" && memTurn !== memLiveSide) return;

  memFlipped.push(idx);
  renderMemoryGrid();

  if(memFlipped.length === 2){
    memLock = true;
    const [i1, i2] = memFlipped;
    const isMatch = memCards[i1] === memCards[i2];

    if(isMatch){
      memMatched.push(i1, i2);
      if(memTurn === "blue") memScoreBlue++;
      else memScorePink++;
      memFlipped = [];
      memLock = false;

      if(memMode === "live" && memLiveRoom){
        await fetch(memoryRoomUrl(memLiveRoom), {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            matched: memMatched, flipped: [], turn: memTurn, scoreBlue: memScoreBlue, scorePink: memScorePink
          })
        });
      }
      renderMemoryGrid();
    }else{
      setTimeout(async () => {
        memFlipped = [];
        if(memMode === "live") memTurn = memTurn === "blue" ? "pink" : "blue";
        memLock = false;

        if(memMode === "live" && memLiveRoom){
          await fetch(memoryRoomUrl(memLiveRoom), {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ flipped: [], turn: memTurn })
          });
        }
        renderMemoryGrid();
      }, 680);
    }
  }
}

function renderMemoryGrid(){
  const grid = document.getElementById("memGrid");
  if(!grid) return;
  grid.className = "mem-grid" + (memSize === 36 ? " grid-6x6" : "");
  grid.innerHTML = "";

  document.getElementById("memScore1El").innerText = String(memScoreBlue);
  document.getElementById("memScore2El").innerText = String(memScorePink);
  document.getElementById("memTurnLbl").innerText = memMode === "solo"
    ? `Eşleşen: ${memMatched.length / 2} / ${memSize / 2}`
    : `Sıra: ${memTurn === "blue" ? "💙 Mavi" : "💖 Pembe"}`;

  memCards.forEach((icon, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mem-card";
    const isMatched = memMatched.includes(idx);
    const isOpen = memFlipped.includes(idx) || isMatched;
    if(isMatched) btn.classList.add("matched");
    else if(isOpen) btn.classList.add("flipped");
    btn.innerText = isOpen ? icon : "❓";
    btn.onclick = () => handleMemoryCardClick(idx);
    grid.appendChild(btn);
  });

  if(memMatched.length === memCards.length && memCards.length > 0){
    const b = document.getElementById("memWinnerBanner");
    if(memMode === "solo"){
      b.innerText = `🎉 Tebrikler! Tüm ${memSize / 2} Çifti Eşleştirdin!`;
    }else{
      let msg = `🤝 Berabere! (${memScoreBlue} - ${memScorePink})`;
      if(memScoreBlue > memScorePink) msg = `🏆 💙 Mavi Kazandı! (${memScoreBlue} - ${memScorePink})`;
      else if(memScorePink > memScoreBlue) msg = `🏆 💖 Pembe Kazandı! (${memScorePink} - ${memScoreBlue})`;
      b.innerText = msg;
    }
    b.classList.remove("hidden");
    triggerFireworks(7);
    spawnConfetti(28);
  }
}

/* ==========================================
   5. SOS MEGA STRATEJİ (3x3 / 5x5 / 7x7 + BOT + 2P + CANLI ODA)
   ========================================== */
let sosMode = "bot";
let sosSize = 5;
let sosChar = "S";
let sosBoard = [];
let sosTurn = "blue";
let sosBlueScore = 0;
let sosPinkScore = 0;

let sosLiveRoom = "";
let sosLiveSide = "blue";
let sosLivePoll = null;

function sosRoomUrl(code){
  return `${FIREBASE_DB_URL.replace(/\/+$/, "")}/sos_rooms/${encodeURIComponent(code)}.json`;
}

function stopSosLiveSync(){
  if(sosLivePoll){ clearInterval(sosLivePoll); sosLivePoll = null; }
}

function setSosMode(mode){
  sosMode = mode;
  document.getElementById("sosModeBotBtn").classList.toggle("active-mode", mode === "bot");
  document.getElementById("sosMode2pBtn").classList.toggle("active-mode", mode === "2p");
  document.getElementById("sosModeLiveBtn").classList.toggle("active-mode", mode === "live");
  document.getElementById("sosLivePanel").classList.toggle("hidden", mode !== "live");
  if(mode !== "live") stopSosLiveSync();
  startSosGame();
}

function setSosSize(sz){
  sosSize = sz;
  document.getElementById("sosSize3").classList.toggle("active-mode", sz === 3);
  document.getElementById("sosSize5").classList.toggle("active-mode", sz === 5);
  document.getElementById("sosSize7").classList.toggle("active-mode", sz === 7);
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

async function joinSosLiveRoom(){
  const code = (document.getElementById("sosRoomCodeInput").value || "").trim().replace(/[^a-zA-Z0-9_-]/g, "");
  if(!code){
    document.getElementById("sosLiveStatusText").innerText = "Önce oda kodu yaz!";
    return;
  }
  sosLiveRoom = code;
  try{
    let res = await fetch(sosRoomUrl(code));
    let data = await res.json();
    if(!data){
      data = {
        size: sosSize,
        board: Array(sosSize * sosSize).fill(""),
        turn: "blue",
        blueScore: 0,
        pinkScore: 0
      };
      await fetch(sosRoomUrl(code), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
    }
    applySosState(data);
    document.getElementById("sosLiveStatusText").innerText = `Oda: ${code} · Bağlandı (${sosLiveSide === "blue" ? "💙 Mavi" : "💖 Pembe"})`;

    stopSosLiveSync();
    sosLivePoll = setInterval(async () => {
      if(sosMode !== "live" || !sosLiveRoom) return;
      try{
        const r = await fetch(sosRoomUrl(sosLiveRoom));
        const d = await r.json();
        if(d) applySosState(d);
      }catch(_e){}
    }, 900);
  }catch(_e){
    document.getElementById("sosLiveStatusText").innerText = "Bağlantı hatası.";
  }
}

function applySosState(d){
  sosSize = Number(d.size || 5);
  sosBoard = Array.isArray(d.board) ? d.board : Array(sosSize * sosSize).fill("");
  sosTurn = d.turn || "blue";
  sosBlueScore = Number(d.blueScore || 0);
  sosPinkScore = Number(d.pinkScore || 0);
  renderSosGrid();
}

async function startSosGame(){
  sosBoard = Array(sosSize * sosSize).fill("");
  sosTurn = "blue";
  sosBlueScore = 0;
  sosPinkScore = 0;
  document.getElementById("sosWinnerBanner").classList.add("hidden");

  if(sosMode === "live" && sosLiveRoom){
    await fetch(sosRoomUrl(sosLiveRoom), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        size: sosSize, board: sosBoard, turn: "blue", blueScore: 0, pinkScore: 0
      })
    });
  }
  renderSosGrid();
}

function countNewSosAt(board, size, idx){
  const r = Math.floor(idx / size);
  const c = idx % size;
  const val = board[idx];
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  let pts = 0;

  const getCell = (rr, cc) => {
    if(rr < 0 || rr >= size || cc < 0 || cc >= size) return "";
    return board[rr * size + cc];
  };

  for(const [dr, dc] of dirs){
    if(val === "O"){
      if(getCell(r - dr, c - dc) === "S" && getCell(r + dr, c + dc) === "S") pts++;
    }else if(val === "S"){
      if(getCell(r + dr, c + dc) === "O" && getCell(r + 2 * dr, c + 2 * dc) === "S") pts++;
      if(getCell(r - dr, c - dc) === "O" && getCell(r - 2 * dr, c - 2 * dc) === "S") pts++;
    }
  }
  return pts;
}

async function playSosMove(idx, letter){
  if(sosBoard[idx]) return;
  sosBoard[idx] = letter;
  const gained = countNewSosAt(sosBoard, sosSize, idx);

  if(gained > 0){
    if(sosTurn === "blue") sosBlueScore += gained;
    else sosPinkScore += gained;
  }else{
    sosTurn = sosTurn === "blue" ? "pink" : "blue";
  }

  if(sosMode === "live" && sosLiveRoom){
    await fetch(sosRoomUrl(sosLiveRoom), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        board: sosBoard, turn: sosTurn, blueScore: sosBlueScore, pinkScore: sosPinkScore
      })
    });
  }

  renderSosGrid();

  if(sosMode === "bot" && sosTurn === "pink" && sosBoard.includes("")){
    setTimeout(makeBotSosMove, 360);
  }
}

function makeBotSosMove(){
  if(sosTurn !== "pink" || !sosBoard.includes("")) return;
  const empties = [];
  sosBoard.forEach((v, i) => { if(!v) empties.push(i); });
  if(empties.length === 0) return;

  for(const idx of empties){
    for(const ch of ["S", "O"]){
      const copy = [...sosBoard];
      copy[idx] = ch;
      if(countNewSosAt(copy, sosSize, idx) > 0){
        playSosMove(idx, ch);
        return;
      }
    }
  }

  const pickIdx = empties[Math.floor(Math.random() * empties.length)];
  const pickChar = Math.random() > 0.5 ? "S" : "O";
  playSosMove(pickIdx, pickChar);
}

function renderSosGrid(){
  const grid = document.getElementById("sosGrid");
  if(!grid) return;
  grid.style.gridTemplateColumns = `repeat(${sosSize}, 1fr)`;
  grid.innerHTML = "";

  document.getElementById("sosBlueScoreEl").innerText = String(sosBlueScore);
  document.getElementById("sosPinkScoreEl").innerText = String(sosPinkScore);
  const p2Name = sosMode === "bot" ? "🤖 Bot" : "💖 Pembe";
  document.getElementById("sosPinkLbl").innerHTML = `${p2Name}: <b id="sosPinkScoreEl">${sosPinkScore}</b>`;
  document.getElementById("sosTurnLbl").innerText = `Sıra: ${sosTurn === "blue" ? "💙 Mavi" : p2Name} (Harf: ${sosChar})`;

  sosBoard.forEach((val, idx) => {
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "sos-cell" + (sosSize === 7 ? " cell-7" : "");
    if(val === "S") cell.classList.add("val-s");
    if(val === "O") cell.classList.add("val-o");
    cell.innerText = val;
    cell.onclick = () => {
      if(val) return;
      if(sosMode === "bot" && sosTurn !== "blue") return;
      if(sosMode === "live" && sosTurn !== sosLiveSide) return;
      playSosMove(idx, sosChar);
    };
    grid.appendChild(cell);
  });

  if(!sosBoard.includes("")){
    const b = document.getElementById("sosWinnerBanner");
    let msg = `🤝 Berabere! (${sosBlueScore} - ${sosPinkScore})`;
    if(sosBlueScore > sosPinkScore) msg = `🏆 💙 Mavi Kazandı! (${sosBlueScore} - ${sosPinkScore})`;
    else if(sosPinkScore > sosBlueScore) msg = `🏆 ${p2Name} Kazandı! (${sosPinkScore} - ${sosBlueScore})`;
    b.innerText = msg;
    b.classList.remove("hidden");
    triggerFireworks(7);
    spawnConfetti(28);
  }
}