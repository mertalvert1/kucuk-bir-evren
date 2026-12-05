/* ==========================================
   2. OYUN & MODAL PENCERE YÖNETİMİ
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

/* --- 1. BUZ HOKEYİ (MİNİMUM HIZ KORUMASI + PEMBE TARAF KAZANAN EKRANI DÜZELTMELİ) --- */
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
  const speed = 5.6;
  puck.vx = Math.sin(angle) * speed;
  puck.vy = (towardTop ? -1 : 1) * Math.cos(angle) * speed;
}

function updateHockeyScoreboard(){
  const topName = hkMode === "bot" ? "🤖 Bot" : "💖 Pembe";
  const botName = hkMode === "bot" ? "💙 Sen" : "💙 Mavi";
  document.getElementById("hkLabelTop").innerHTML = `${topName}: <b id="hkScoreTop">${hkScoreTop}</b>`;
  document.getElementById("hkLabelBottom").innerHTML = `${botName}: <b id="hkScoreBottom">${hkScoreBottom}</b>`;
}

function checkHockeyWinnerBanner(){
  const b = document.getElementById("hkWinnerBanner");
  if(hkScoreBottom >= 5){
    if(!hkGameOver){
      hkGameOver = true;
      const winText = hkMode === "bot" ? "🏆 Tebrikler! Botu 5 Golle Yendin!" : "🏆 💙 Mavi (Mert) 5 Golle Kazandı!";
      b.innerText = winText;
      b.classList.remove("hidden");
      triggerFireworks(7);
      spawnConfetti(30);
    }
  }else if(hkScoreTop >= 5){
    if(!hkGameOver){
      hkGameOver = true;
      const winText = hkMode === "bot" ? "🤖 Bot 5 Golle Kazandı! Rövanşa Bas!" : "🏆 💖 Pembe (İlayda) 5 Golle Kazandı!";
      b.innerText = winText;
      b.classList.remove("hidden");
      triggerFireworks(7);
      spawnConfetti(30);
    }
  }else{
    hkGameOver = false;
    b.classList.add("hidden");
  }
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
            checkHockeyWinnerBanner();
          }
        }
      }catch(_e){}
    }, 110);
  }catch(_e){
    document.getElementById("hkLiveStatusText").innerText = "Bağlantı hatası.";
  }
}

async function resetHockeyGame(){
  hkScoreTop = 0;
  hkScoreBottom = 0;
  hkGameOver = false;
  pBottom.x = HK_W / 2; pBottom.y = HK_H - 70;
  pTop.x = HK_W / 2; pTop.y = 70;
  document.getElementById("hkWinnerBanner").classList.add("hidden");
  document.getElementById("hkStatusBanner").innerText = "Hedef: 5 Gol";
  updateHockeyScoreboard();
  resetPuck(Math.random() > 0.5);

  if(hkMode === "live" && hkLiveRoomCode){
    try{
      await fetch(hockeyRoomUrl(hkLiveRoomCode), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          puckX: puck.x, puckY: puck.y, scoreBlue: 0, scorePink: 0
        })
      });
    }catch(_e){}
  }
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
    const minSpd = 5.2;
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

  // Minimum hız koruması: Diskin sahanın ortasında durmasını engeller
  const curSpd = Math.hypot(puck.vx, puck.vy);
  if(curSpd > 0.01 && curSpd < 4.2){
    puck.vx = (puck.vx / curSpd) * 4.2;
    puck.vy = (puck.vy / curSpd) * 4.2;
  }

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
        checkHockeyWinnerBanner();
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
        checkHockeyWinnerBanner();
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

/* --- 2. BİLGİ YARIŞI --- */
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
  { cat: "Coğrafya", q: "Van Gölü hangi bölgemizde yer alır?", opts: ["Karadeniz", "İç Anadolu", "Doğu Anadolu", "Güneydoğu Anadolu"], ans: 2 },
  { cat: "Spor", q: "Olimpiyat halkaları kaç tanedir?", opts: ["4", "5", "6", "7"], ans: 1 },
  { cat: "Genel Kültür", q: "Bir gün kaç saniyedir?", opts: ["3600", "43200", "86400", "96000"], ans: 2 },
  { cat: "Doğa", q: "Kutup ayıları hangi kutupta yaşar?", opts: ["Güney Kutbu", "Kuzey Kutbu", "Her ikisinde", "Ekvator"], ans: 1 },
  { cat: "Edebiyat", q: "Suç ve Ceza romanının yazarı kimdir?", opts: ["Tolstoy", "Dostoyevski", "Çehov", "Gogol"], ans: 1 }
];

let triviaMode = "solo";
let triviaTimerId = null;
let triviaTimeLeft = 120;
let triviaScore = 0;
let triviaUsedIndices = new Set();
let currentTriviaQ = null;

let liveRoomCode = "";
let liveSide = "blue";
let livePollTimer = null;
let liveRenderedQIdx = -1;
let liveAnsweredQIdx = -1;
let liveFinishedCelebrated = false;

function triviaRoomUrl(code){
  return `${FIREBASE_DB_URL.replace(/\/+$/, "")}/trivia_rooms/${encodeURIComponent(code)}.json`;
}

function stopTriviaLiveSync(){
  if(livePollTimer){ clearInterval(livePollTimer); livePollTimer = null; }
  if(triviaTimerId){ clearInterval(triviaTimerId); triviaTimerId = null; }
}

function setTriviaMode(mode){
  triviaMode = mode;
  document.getElementById("triviaSoloBtn").classList.toggle("active-mode", mode === "solo");
  document.getElementById("triviaLiveBtn").classList.toggle("active-mode", mode === "live");
  document.getElementById("triviaSoloPanel").classList.toggle("hidden", mode !== "solo");
  document.getElementById("triviaLivePanel").classList.toggle("hidden", mode !== "live");
  document.getElementById("triviaStartBtn").classList.toggle("hidden", mode === "live");
  document.getElementById("triviaWinnerBanner").classList.add("hidden");
  stopTriviaLiveSync();
  if(mode === "solo") syncTriviaClock();
}

function selectLiveSide(side){
  liveSide = side;
  document.getElementById("liveSideBlueBtn").classList.toggle("active-mode", side === "blue");
  document.getElementById("liveSidePinkBtn").classList.toggle("active-mode", side === "pink");
}

function syncTriviaClock(){
  const sel = document.getElementById("triviaSecSelect");
  const val = Number(sel ? sel.value : 120);
  const el = document.getElementById("triviaClockEl");
  if(el) el.innerText = val >= 9999 ? "⏱️ ∞" : `⏱️ ${formatClock(val)}`;
}

function pickNextTriviaQuestion(){
  if(triviaUsedIndices.size >= TRIVIA_POOL.length) triviaUsedIndices.clear();
  let idx = Math.floor(Math.random() * TRIVIA_POOL.length);
  while(triviaUsedIndices.has(idx)){
    idx = (idx + 1) % TRIVIA_POOL.length;
  }
  triviaUsedIndices.add(idx);
  currentTriviaQ = TRIVIA_POOL[idx];

  document.getElementById("triviaCatBadge").innerText = `📚 ${currentTriviaQ.cat}`;
  document.getElementById("triviaQuestionEl").innerText = currentTriviaQ.q;
  document.getElementById("triviaFbEl").innerText = "";

  const optsEl = document.getElementById("triviaOptsEl");
  optsEl.innerHTML = "";
  currentTriviaQ.opts.forEach((optText, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "quiz-opt-btn";
    btn.innerText = optText;
    btn.onclick = () => answerSoloTrivia(i, btn);
    optsEl.appendChild(btn);
  });
}

function answerSoloTrivia(choiceIdx, btnEl){
  if(!currentTriviaQ) return;
  const fb = document.getElementById("triviaFbEl");
  const allBtns = document.querySelectorAll("#triviaOptsEl .quiz-opt-btn");
  allBtns.forEach((b) => b.disabled = true);

  if(choiceIdx === currentTriviaQ.ans){
    triviaScore++;
    document.getElementById("triviaScoreEl").innerText = String(triviaScore);
    btnEl.style.background = "rgba(128, 237, 153, 0.35)";
    btnEl.style.borderColor = "#80ed99";
    fb.style.color = "#80ed99";
    fb.innerText = "🎉 Doğru cevap!";
    spawnBurst(window.innerWidth / 2, window.innerHeight * 0.45);
  }else{
    btnEl.style.background = "rgba(255, 77, 121, 0.35)";
    btnEl.style.borderColor = "#ff4d79";
    fb.style.color = "#ff9bc8";
    fb.innerText = `❌ Yanlış! Doğru cevap: ${currentTriviaQ.opts[currentTriviaQ.ans]}`;
  }

  setTimeout(() => {
    if(triviaMode === "solo" && activeGameWindow === "trivia") pickNextTriviaQuestion();
  }, 950);
}

function startTriviaRace(){
  stopTriviaLiveSync();
  triviaScore = 0;
  triviaUsedIndices.clear();
  document.getElementById("triviaScoreEl").innerText = "0";
  document.getElementById("triviaWinnerBanner").classList.add("hidden");

  const sel = document.getElementById("triviaSecSelect");
  const total = Number(sel ? sel.value : 120);
  triviaTimeLeft = total;
  syncTriviaClock();
  pickNextTriviaQuestion();

  if(total < 9999){
    triviaTimerId = setInterval(() => {
      triviaTimeLeft--;
      document.getElementById("triviaClockEl").innerText = `⏱️ ${formatClock(triviaTimeLeft)}`;
      if(triviaTimeLeft <= 0){
        clearInterval(triviaTimerId);
        triviaTimerId = null;
        document.getElementById("triviaOptsEl").innerHTML = "";
        const banner = document.getElementById("triviaWinnerBanner");
        banner.innerText = `🏁 Süre Doldu! Toplam Doğru Sayın: ${triviaScore} ⭐`;
        banner.classList.remove("hidden");
        triggerFireworks(5);
      }
    }, 1000);
  }
}

async function joinTriviaLiveRoom(){
  const code = (document.getElementById("liveRoomCodeInput").value || "").trim().replace(/[^a-zA-Z0-9_-]/g, "");
  if(!code){
    document.getElementById("liveWaitBadge").innerText = "Oda kodu girin!";
    return;
  }
  liveRoomCode = code;
  liveRenderedQIdx = -1;
  liveAnsweredQIdx = -1;
  liveFinishedCelebrated = false;

  const dur = Number(document.getElementById("liveDurationSelect").value || 90);
  const res = await fetch(triviaRoomUrl(code));
  let data = await res.json();
  if(!data){
    const order = Array.from({ length: TRIVIA_POOL.length }, (_, i) => i).sort(() => Math.random() - 0.5);
    data = {
      order,
      qIndex: 0,
      blueScore: 0,
      pinkScore: 0,
      blueAnswered: -1,
      pinkAnswered: -1,
      endTime: Date.now() + dur * 1000,
      duration: dur
    };
    await fetch(triviaRoomUrl(code), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
  }

  document.getElementById("liveWaitBadge").innerText = `Oda: ${code} Bağlı`;
  if(livePollTimer) clearInterval(livePollTimer);
  livePollTimer = setInterval(pollTriviaLiveRoom, 900);
  pollTriviaLiveRoom();
}

async function restartTriviaLiveRoom(){
  if(!liveRoomCode) return;
  const dur = Number(document.getElementById("liveDurationSelect").value || 90);
  const order = Array.from({ length: TRIVIA_POOL.length }, (_, i) => i).sort(() => Math.random() - 0.5);
  liveRenderedQIdx = -1;
  liveAnsweredQIdx = -1;
  liveFinishedCelebrated = false;
  document.getElementById("triviaWinnerBanner").classList.add("hidden");

  await fetch(triviaRoomUrl(liveRoomCode), {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      order,
      qIndex: 0,
      blueScore: 0,
      pinkScore: 0,
      blueAnswered: -1,
      pinkAnswered: -1,
      endTime: Date.now() + dur * 1000,
      duration: dur
    })
  });
  pollTriviaLiveRoom();
}

async function pollTriviaLiveRoom(){
  if(triviaMode !== "live" || !liveRoomCode) return;
  try{
    const res = await fetch(triviaRoomUrl(liveRoomCode));
    const data = await res.json();
    if(!data) return;

    document.getElementById("liveBlueScoreEl").innerText = String(data.blueScore || 0);
    document.getElementById("livePinkScoreEl").innerText = String(data.pinkScore || 0);

    const remSec = Math.max(0, Math.ceil(((data.endTime || 0) - Date.now()) / 1000));
    document.getElementById("liveClockEl").innerText = `⏱️ ${formatClock(remSec)}`;

    if(remSec <= 0){
      document.getElementById("triviaOptsEl").innerHTML = "";
      const b = data.blueScore || 0;
      const p = data.pinkScore || 0;
      const banner = document.getElementById("triviaWinnerBanner");
      banner.innerText = b > p ? `🏆 💙 Mavi (Mert) Kazandı! (${b} - ${p})`
        : (p > b ? `🏆 💖 Pembe (İlayda) Kazandı! (${p} - ${b})` : `🤝 Berabere! (${b} - ${p})`);
      banner.classList.remove("hidden");
      if(!liveFinishedCelebrated){
        liveFinishedCelebrated = true;
        triggerFireworks(6);
      }
      return;
    }

    const qIdx = data.qIndex || 0;
    const order = data.order || [0];
    const poolIdx = order[qIdx % order.length];
    const qObj = TRIVIA_POOL[poolIdx];

    if(liveRenderedQIdx !== qIdx && qObj){
      liveRenderedQIdx = qIdx;
      document.getElementById("triviaCatBadge").innerText = `Soru #${qIdx + 1} · ${qObj.cat}`;
      document.getElementById("triviaQuestionEl").innerText = qObj.q;
      document.getElementById("triviaFbEl").innerText = "";

      const optsEl = document.getElementById("triviaOptsEl");
      optsEl.innerHTML = "";
      qObj.opts.forEach((optText, i) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "quiz-opt-btn";
        btn.innerText = optText;
        btn.onclick = () => submitLiveTriviaAnswer(qIdx, i, qObj.ans, data);
        optsEl.appendChild(btn);
      });
    }
  }catch(_e){}
}

async function submitLiveTriviaAnswer(qIdx, chosenIdx, correctIdx, latestData){
  if(liveAnsweredQIdx === qIdx) return;
  liveAnsweredQIdx = qIdx;

  const isCorrect = chosenIdx === correctIdx;
  const fb = document.getElementById("triviaFbEl");
  fb.style.color = isCorrect ? "#80ed99" : "#ff9bc8";
  fb.innerText = isCorrect ? "✅ Doğru! Rakip bekleniyor..." : "❌ Yanlış! Rakip bekleniyor...";

  document.querySelectorAll("#triviaOptsEl .quiz-opt-btn").forEach((b) => b.disabled = true);

  const patch = {};
  if(liveSide === "blue"){
    patch.blueAnswered = qIdx;
    if(isCorrect) patch.blueScore = (latestData.blueScore || 0) + 1;
  }else{
    patch.pinkAnswered = qIdx;
    if(isCorrect) patch.pinkScore = (latestData.pinkScore || 0) + 1;
  }

  await fetch(triviaRoomUrl(liveRoomCode), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch)
  });

  const checkRes = await fetch(triviaRoomUrl(liveRoomCode));
  const checkData = await checkRes.json();
  if(checkData && checkData.blueAnswered >= qIdx && checkData.pinkAnswered >= qIdx){
    await fetch(triviaRoomUrl(liveRoomCode), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ qIndex: qIdx + 1 })
    });
  }
}

/* --- 3. ADAM ASMACA (KAYBEDİNCE HARF VURGULU) --- */
const HANGMAN_WORDS = [
  { cat: "city", word: "İSTANBUL", hint: "İki kıtayı birleştiren büyülü şehir" },
  { cat: "city", word: "KAPADOKYA", hint: "Peri bacaları ve sıcak hava balonlarıyla ünlü bölge" },
  { cat: "city", word: "ANTALYA", hint: "Turkuaz sahilleri ve güneşiyle ünlü tatil şehri" },
  { cat: "city", word: "VENEDİK", hint: "Kanalları ve gondollarıyla ünlü İtalyan şehri" },
  { cat: "city", word: "PARİS", hint: "Işıklar şehri ve Eyfel Kulesi'nin evi" },
  { cat: "nature", word: "KIZIL TİLKİ", hint: "Kurnaz, sevimli ve bize özel anısı olan orman canlısı" },
  { cat: "nature", word: "BEYAZ TAVŞAN", hint: "Tilkinin en yakın arkadaşı, pamuk gibi sevimli canlı" },
  { cat: "nature", word: "YUNUS BALIĞI", hint: "Denizlerin en neşeli ve zeki memelisi" },
  { cat: "nature", word: "KUTUP YILDIZI", hint: "Gece gökyüzünde her zaman kuzeyi gösteren yol gösterici" },
  { cat: "sci", word: "SAMANYOLU", hint: "Güneş Sistemimizin içinde bulunduğu galaksi" },
  { cat: "sci", word: "ASTRONOT", hint: "Uzay yolculuğuna çıkan kaşif" },
  { cat: "sci", word: "TELESKOP", hint: "Uzak yıldızları ve gezegenleri gözlemleme aracı" },
  { cat: "sci", word: "KARADELİK", hint: "Işığın bile çekiminden kaçamadığı kozmik gizem" },
  { cat: "life", word: "SONSUZ SEVGİ", hint: "27 Mart'tan beri kalbimizde büyüyen en güzel duygu" },
  { cat: "life", word: "KAHVE KEYFİ", hint: "Karşılıklı sohbet ederken içilen en güzel eşlikçi" },
  { cat: "life", word: "GÜLÜMSEME", hint: "Yüzüne en çok yakışan ve dünyamı aydınlatan ifade" },
  { cat: "life", word: "HAYALLERİMİZ", hint: "Gelecekte el ele gerçekleştireceğimiz tüm planlar" }
];

const TR_ALPHABET = ["A","B","C","Ç","D","E","F","G","Ğ","H","I","İ","J","K","L","M","N","O","Ö","P","R","S","Ş","T","U","Ü","V","Y","Z"];

let hmMode = "solo";
let hmCategory = "all";
let hmCurrentObj = HANGMAN_WORDS[0];
let hmGuessed = [];
let hmLives = 6;
let hmScore = 0;

let hmLiveRoom = "";
let hmLiveSide = "blue";
let hmLivePollTimer = null;

function hangmanRoomUrl(code){
  return `${FIREBASE_DB_URL.replace(/\/+$/, "")}/hangman_rooms/${encodeURIComponent(code)}.json`;
}

function stopHangmanLiveSync(){
  if(hmLivePollTimer){ clearInterval(hmLivePollTimer); hmLivePollTimer = null; }
}

function setHangmanMode(mode){
  hmMode = mode;
  document.getElementById("hmModeSoloBtn").classList.toggle("active-mode", mode === "solo");
  document.getElementById("hmModeLiveBtn").classList.toggle("active-mode", mode === "live");
  document.getElementById("hangmanLivePanel").classList.toggle("hidden", mode !== "live");
  if(mode !== "live") stopHangmanLiveSync();
  resetHangmanGame();
}

function selectHangmanLiveSide(side){
  hmLiveSide = side;
  document.getElementById("hmSideBlueBtn").classList.toggle("active-mode", side === "blue");
  document.getElementById("hmSidePinkBtn").classList.toggle("active-mode", side === "pink");
}

function setHangmanCategory(cat){
  hmCategory = cat;
  const map = { all: "hmCatAll", city: "hmCatCity", nature: "hmCatNature", sci: "hmCatSci", life: "hmCatLife" };
  Object.entries(map).forEach(([k, id]) => {
    document.getElementById(id).classList.toggle("active-mode", k === cat);
  });
  const names = { all: "Karışık Mega", city: "Şehirler & Ülkeler", nature: "Doğa & Hayvanlar", sci: "Bilim & Uzay", life: "Günlük & Duygu" };
  document.getElementById("hmCategoryTitleEl").innerText = `Kategori: ${names[cat] || "Karışık"}`;
  resetHangmanGame();
}

function pickHangmanWord(){
  const pool = hmCategory === "all" ? HANGMAN_WORDS : HANGMAN_WORDS.filter((w) => w.cat === hmCategory);
  return pool[Math.floor(Math.random() * pool.length)] || HANGMAN_WORDS[0];
}

function renderHangmanUI(){
  document.getElementById("hmLivesEl").innerText = String(hmLives);
  document.getElementById("hmScoreEl").innerText = String(hmScore);
  document.getElementById("hmHintEl").innerText = `💡 İpucu: ${hmCurrentObj.hint}`;

  const slotsEl = document.getElementById("hmWordSlots");
  slotsEl.innerHTML = "";
  let allRevealed = true;
  for(const ch of hmCurrentObj.word){
    const span = document.createElement("div");
    if(ch === " "){
      span.className = "hm-slot space-slot";
    }else{
      span.className = "hm-slot";
      if(hmGuessed.includes(ch)){
        span.innerText = ch;
      }else if(hmLives <= 0){
        span.innerText = ch;
        span.classList.add("revealed");
        allRevealed = false;
      }else{
        span.innerText = "";
        allRevealed = false;
      }
    }
    slotsEl.appendChild(span);
  }

  const kbEl = document.getElementById("hmKeyboard");
  kbEl.innerHTML = "";
  const finished = hmLives <= 0 || allRevealed;

  TR_ALPHABET.forEach((letter) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "hm-key";
    btn.innerText = letter;
    const used = hmGuessed.includes(letter);
    if(used){
      btn.disabled = true;
      btn.classList.add(hmCurrentObj.word.includes(letter) ? "used-ok" : "used-bad");
    }else if(finished){
      btn.disabled = true;
    }else{
      btn.onclick = () => guessHangmanLetter(letter);
    }
    kbEl.appendChild(btn);
  });

  const banner = document.getElementById("hmWinnerBanner");
  if(allRevealed){
    banner.innerText = `🎉 Harika! Kelimeyi buldun: ${hmCurrentObj.word}`;
    banner.classList.remove("hidden");
  }else if(hmLives <= 0){
    banner.innerText = `💔 Hak bitti! Doğru kelime: ${hmCurrentObj.word}`;
    banner.classList.remove("hidden");
  }else{
    banner.classList.add("hidden");
  }
}

async function guessHangmanLetter(letter){
  if(hmGuessed.includes(letter) || hmLives <= 0) return;
  hmGuessed.push(letter);
  if(!hmCurrentObj.word.includes(letter)){
    hmLives = Math.max(0, hmLives - 1);
  }else{
    const won = hmCurrentObj.word.split("").every((c) => c === " " || hmGuessed.includes(c));
    if(won){
      hmScore += 10;
      triggerFireworks(5);
      spawnConfetti(22);
    }
  }
  renderHangmanUI();

  if(hmMode === "live" && hmLiveRoom){
    await fetch(hangmanRoomUrl(hmLiveRoom), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ guessed: hmGuessed, lives: hmLives, score: hmScore })
    });
  }
}

async function resetHangmanGame(){
  hmCurrentObj = pickHangmanWord();
  hmGuessed = [];
  hmLives = 6;
  renderHangmanUI();

  if(hmMode === "live" && hmLiveRoom){
    await fetch(hangmanRoomUrl(hmLiveRoom), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ wordObj: hmCurrentObj, guessed: [], lives: 6, score: hmScore })
    });
  }
}

async function nextHangmanWordLive(){
  await resetHangmanGame();
}

async function joinHangmanLiveRoom(){
  const code = (document.getElementById("hmRoomCodeInput").value || "").trim().replace(/[^a-zA-Z0-9_-]/g, "");
  if(!code){
    document.getElementById("hmLiveStatusText").innerText = "Önce oda kodu yaz!";
    return;
  }
  hmLiveRoom = code;
  const res = await fetch(hangmanRoomUrl(code));
  const data = await res.json();
  if(!data){
    await resetHangmanGame();
  }else{
    hmCurrentObj = data.wordObj || pickHangmanWord();
    hmGuessed = data.guessed || [];
    hmLives = typeof data.lives === "number" ? data.lives : 6;
    hmScore = data.score || 0;
    renderHangmanUI();
  }
  document.getElementById("hmLiveStatusText").innerText = `Oda: ${code} · Ortak Kelime Modu Aktif`;
  if(hmLivePollTimer) clearInterval(hmLivePollTimer);
  hmLivePollTimer = setInterval(async () => {
    if(hmMode !== "live" || !hmLiveRoom) return;
    try{
      const r = await fetch(hangmanRoomUrl(hmLiveRoom));
      const d = await r.json();
      if(!d) return;
      hmCurrentObj = d.wordObj || hmCurrentObj;
      hmGuessed = d.guessed || [];
      hmLives = typeof d.lives === "number" ? d.lives : 6;
      hmScore = d.score || 0;
      renderHangmanUI();
    }catch(_e){}
  }, 1100);
}

/* --- 4. HAFIZA KAPIŞMASI (1. KART CANLI SENKRONİZASYONU + SOLO COMBO SKORU) --- */
const MEM_THEMES = {
  love: ["❤️","💖","💍","💌","🌹","🥰","🌙","⭐","✨","💫","🦊","🐰","🍫","🍓","🧸","🎀","🎶","🥂"],
  nature: ["🌸","🌻","🌺","🍀","🦋","🐝","🦊","🐰","🐱","🐶","🐼","🐨","🐬","🦄","🌈","☀️","🍎","🍒"],
  space: ["🚀","🛸","🪐","🌍","🌕","⭐","☄️","🌌","🔭","🛰️","👩‍🚀","⚡","🔥","💎","🔮","🧭","🏔️","🌊"],
  mix: ["❤️","🦊","🐰","🚀","🪐","🌸","🦋","💍","🍫","🧸","🌈","⚡","💎","🎶","🍓","🌙","⭐","🥂"]
};

let memMode = "solo";
let memSize = 20;
let memTheme = "love";
let memCards = [];
let memFlipped = [];
let memMatched = [];
let memLock = false;
let memMoves = 0;
let memSoloScore = 0;
let memSoloCombo = 0;
let memScoreBlue = 0;
let memScorePink = 0;
let memTurn = "blue";

let memLiveRoom = "";
let memLiveSide = "blue";
let memLivePollTimer = null;

function memoryRoomUrl(code){
  return `${FIREBASE_DB_URL.replace(/\/+$/, "")}/memory_rooms/${encodeURIComponent(code)}.json`;
}

function stopMemoryLiveSync(){
  if(memLivePollTimer){ clearInterval(memLivePollTimer); memLivePollTimer = null; }
}

function setMemoryMode(mode){
  memMode = mode;
  document.getElementById("memModeSoloBtn").classList.toggle("active-mode", mode === "solo");
  document.getElementById("memModeLiveBtn").classList.toggle("active-mode", mode === "live");
  document.getElementById("memoryLivePanel").classList.toggle("hidden", mode !== "live");
  if(mode !== "live") stopMemoryLiveSync();
  startMemoryGame();
}

function selectMemoryLiveSide(side){
  memLiveSide = side;
  document.getElementById("memSideBlueBtn").classList.toggle("active-mode", side === "blue");
  document.getElementById("memSidePinkBtn").classList.toggle("active-mode", side === "pink");
}

function setMemorySize(size){
  memSize = size;
  document.getElementById("memSize16").classList.toggle("active-mode", size === 16);
  document.getElementById("memSize20").classList.toggle("active-mode", size === 20);
  document.getElementById("memSize36").classList.toggle("active-mode", size === 36);
  startMemoryGame();
}

function setMemoryTheme(theme){
  memTheme = theme;
  const map = { love: "memThemeLove", nature: "memThemeNature", space: "memThemeSpace", mix: "memThemeMix" };
  Object.entries(map).forEach(([k, id]) => {
    document.getElementById(id).classList.toggle("active-mode", k === theme);
  });
  startMemoryGame();
}

function buildMemoryDeck(){
  const pairCount = memSize / 2;
  const pool = MEM_THEMES[memTheme] || MEM_THEMES.love;
  const chosen = [];
  for(let i = 0; i < pairCount; i++){
    chosen.push(pool[i % pool.length]);
  }
  return [...chosen, ...chosen].sort(() => Math.random() - 0.5);
}

function renderMemoryUI(){
  const grid = document.getElementById("memGrid");
  grid.className = "mem-grid";
  if(memSize === 16) grid.classList.add("grid-4x4");
  if(memSize === 36) grid.classList.add("grid-6x6");

  grid.innerHTML = "";
  memCards.forEach((symbol, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mem-card";
    const isMatched = memMatched.includes(idx);
    const isFlipped = memFlipped.includes(idx);

    if(isMatched){
      btn.classList.add("matched");
      btn.innerText = symbol;
      btn.disabled = true;
    }else if(isFlipped){
      btn.classList.add("flipped");
      btn.innerText = symbol;
    }else{
      btn.innerText = "❓";
      btn.onclick = () => handleMemoryCardClick(idx);
    }
    grid.appendChild(btn);
  });

  const totalPairs = memSize / 2;
  const foundPairs = memMatched.length / 2;

  if(memMode === "live"){
    document.getElementById("memScore1Lbl").innerHTML = `💙 Mavi: <b>${memScoreBlue}</b>`;
    document.getElementById("memScore2Lbl").innerHTML = `💖 Pembe: <b>${memScorePink}</b>`;
    document.getElementById("memTurnLbl").innerText = `Sıra: ${memTurn === "blue" ? "💙 Mavi" : "💖 Pembe"} (${foundPairs}/${totalPairs})`;
  }else{
    document.getElementById("memScore1Lbl").innerHTML = `⭐ Skor: <b>${memSoloScore}</b>`;
    document.getElementById("memScore2Lbl").innerHTML = `🔥 Seri: <b>${memSoloCombo}x</b>`;
    document.getElementById("memTurnLbl").innerText = `Hamle: ${memMoves} · Eşleşen: ${foundPairs}/${totalPairs}`;
  }

  const banner = document.getElementById("memWinnerBanner");
  if(memMatched.length === memCards.length && memCards.length > 0){
    if(memMode === "live"){
      banner.innerText = memScoreBlue > memScorePink ? `🏆 💙 Mavi Kazandı! (${memScoreBlue} - ${memScorePink})`
        : (memScorePink > memScoreBlue ? `🏆 💖 Pembe Kazandı! (${memScorePink} - ${memScoreBlue})` : "🤝 Berabere!");
    }else{
      banner.innerText = `🎉 Tebrikler! ${memMoves} hamlede tüm kartları eşleştirdin! Toplam Skor: ${memSoloScore} ⭐`;
    }
    banner.classList.remove("hidden");
  }else{
    banner.classList.add("hidden");
  }
}

async function handleMemoryCardClick(idx){
  if(memLock || memFlipped.includes(idx) || memMatched.includes(idx)) return;
  if(memMode === "live" && memTurn !== memLiveSide) return;

  memFlipped.push(idx);
  renderMemoryUI();

  // Canlı odada 1. kart açıldığında da diğer ekrana anında gönder
  if(memFlipped.length === 1 && memMode === "live" && memLiveRoom){
    try{
      await fetch(memoryRoomUrl(memLiveRoom), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ flipped: memFlipped })
      });
    }catch(_e){}
    return;
  }

  if(memFlipped.length === 2){
    memLock = true;
    memMoves++;
    const [a, b] = memFlipped;
    const isMatch = memCards[a] === memCards[b];

    if(isMatch){
      memMatched.push(a, b);
      if(memMode === "live"){
        if(memTurn === "blue") memScoreBlue++;
        else memScorePink++;
      }else{
        memSoloCombo++;
        memSoloScore += 10 + (memSoloCombo - 1) * 5;
      }
      memFlipped = [];
      memLock = false;
      renderMemoryUI();

      if(memMatched.length === memCards.length){
        triggerFireworks(6);
        spawnConfetti(28);
      }
    }else{
      if(memMode !== "live") memSoloCombo = 0;
      if(memMode === "live" && memLiveRoom){
        try{
          await fetch(memoryRoomUrl(memLiveRoom), {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ flipped: memFlipped })
          });
        }catch(_e){}
      }
      setTimeout(async () => {
        memFlipped = [];
        if(memMode === "live") memTurn = memTurn === "blue" ? "pink" : "blue";
        memLock = false;
        renderMemoryUI();
        if(memMode === "live" && memLiveRoom){
          await syncMemoryLiveState();
        }
      }, 750);
      return;
    }

    if(memMode === "live" && memLiveRoom){
      await syncMemoryLiveState();
    }
  }
}

async function syncMemoryLiveState(){
  if(!memLiveRoom) return;
  await fetch(memoryRoomUrl(memLiveRoom), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      cards: memCards,
      matched: memMatched,
      flipped: memFlipped,
      scoreBlue: memScoreBlue,
      scorePink: memScorePink,
      turn: memTurn,
      size: memSize
    })
  });
}

async function startMemoryGame(){
  memCards = buildMemoryDeck();
  memFlipped = [];
  memMatched = [];
  memLock = false;
  memMoves = 0;
  memSoloScore = 0;
  memSoloCombo = 0;
  memScoreBlue = 0;
  memScorePink = 0;
  memTurn = "blue";
  renderMemoryUI();

  if(memMode === "live" && memLiveRoom){
    await fetch(memoryRoomUrl(memLiveRoom), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cards: memCards, matched: [], flipped: [], scoreBlue: 0, scorePink: 0, turn: "blue", size: memSize
      })
    });
  }
}

async function joinMemoryLiveRoom(){
  const code = (document.getElementById("memRoomCodeInput").value || "").trim().replace(/[^a-zA-Z0-9_-]/g, "");
  if(!code){
    document.getElementById("memLiveStatusText").innerText = "Önce oda kodu yaz!";
    return;
  }
  memLiveRoom = code;
  const res = await fetch(memoryRoomUrl(code));
  const data = await res.json();
  if(!data){
    await startMemoryGame();
  }else{
    memCards = data.cards || buildMemoryDeck();
    memMatched = data.matched || [];
    memFlipped = data.flipped || [];
    memScoreBlue = data.scoreBlue || 0;
    memScorePink = data.scorePink || 0;
    memTurn = data.turn || "blue";
    memSize = data.size || memCards.length;
    renderMemoryUI();
  }
  document.getElementById("memLiveStatusText").innerText = `Oda: ${code} · Sıra tabanlı canlı hafıza aktif`;
  if(memLivePollTimer) clearInterval(memLivePollTimer);
  memLivePollTimer = setInterval(async () => {
    if(memMode !== "live" || !memLiveRoom || memLock) return;
    try{
      const r = await fetch(memoryRoomUrl(memLiveRoom));
      const d = await r.json();
      if(!d) return;
      memCards = d.cards || memCards;
      memMatched = d.matched || [];
      memFlipped = d.flipped || [];
      memScoreBlue = d.scoreBlue || 0;
      memScorePink = d.scorePink || 0;
      memTurn = d.turn || "blue";
      memSize = d.size || memCards.length;
      renderMemoryUI();
    }catch(_e){}
  }, 900);
}

/* --- 5. SOS MEGA STRATEJİ (SOS YAPAN HÜCRELER ALTIN PARLAMA VURGULU) --- */
let sosMode = "bot";
let sosSize = 5;
let sosSelectedChar = "S";
let sosBoard = [];
let sosHitCells = [];
let sosBlueScore = 0;
let sosPinkScore = 0;
let sosTurn = "blue";
let sosBotTimer = null;

let sosLiveRoom = "";
let sosLiveSide = "blue";
let sosLivePollTimer = null;

function sosRoomUrl(code){
  return `${FIREBASE_DB_URL.replace(/\/+$/, "")}/sos_rooms/${encodeURIComponent(code)}.json`;
}

function stopSosLiveSync(){
  if(sosLivePollTimer){ clearInterval(sosLivePollTimer); sosLivePollTimer = null; }
  if(sosBotTimer){ clearTimeout(sosBotTimer); sosBotTimer = null; }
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

function selectSosLiveSide(side){
  sosLiveSide = side;
  document.getElementById("sosSideBlueBtn").classList.toggle("active-mode", side === "blue");
  document.getElementById("sosSidePinkBtn").classList.toggle("active-mode", side === "pink");
}

function setSosSize(size){
  sosSize = size;
  document.getElementById("sosSize3").classList.toggle("active-mode", size === 3);
  document.getElementById("sosSize5").classList.toggle("active-mode", size === 5);
  document.getElementById("sosSize7").classList.toggle("active-mode", size === 7);
  startSosGame();
}

function setSosChar(ch){
  sosSelectedChar = ch;
  document.getElementById("sosCharS").classList.toggle("active-mode", ch === "S");
  document.getElementById("sosCharO").classList.toggle("active-mode", ch === "O");
}

function findNewSosGroupsAt(board, size, idx){
  const r = Math.floor(idx / size);
  const c = idx % size;
  const val = board[idx];
  const dirs = [[0,1], [1,0], [1,1], [1,-1]];
  const groups = [];

  const getCell = (rr, cc) => {
    if(rr < 0 || rr >= size || cc < 0 || cc >= size) return "";
    return board[rr * size + cc];
  };

  for(const [dr, dc] of dirs){
    if(val === "O"){
      if(getCell(r - dr, c - dc) === "S" && getCell(r + dr, c + dc) === "S"){
        groups.push([(r - dr) * size + (c - dc), idx, (r + dr) * size + (c + dc)]);
      }
    }else if(val === "S"){
      if(getCell(r + dr, c + dc) === "O" && getCell(r + 2 * dr, c + 2 * dc) === "S"){
        groups.push([idx, (r + dr) * size + (c + dc), (r + 2 * dr) * size + (c + 2 * dc)]);
      }
      if(getCell(r - dr, c - dc) === "O" && getCell(r - 2 * dr, c - 2 * dc) === "S"){
        groups.push([idx, (r - dr) * size + (c - dc), (r - 2 * dr) * size + (c - 2 * dc)]);
      }
    }
  }
  return groups;
}

function countNewSosAt(board, size, idx){
  return findNewSosGroupsAt(board, size, idx).length;
}

function renderSosGrid(){
  const grid = document.getElementById("sosGrid");
  grid.style.gridTemplateColumns = `repeat(${sosSize}, minmax(0, 1fr))`;
  grid.innerHTML = "";
  const hitSet = new Set(sosHitCells);

  sosBoard.forEach((cellVal, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sos-cell";
    if(sosSize === 7) btn.classList.add("cell-7");
    if(cellVal === "S") btn.classList.add("val-s");
    if(cellVal === "O") btn.classList.add("val-o");
    if(hitSet.has(idx)) btn.classList.add("sos-hit");
    btn.innerText = cellVal || "";
    btn.disabled = Boolean(cellVal);
    btn.onclick = () => handleSosMove(idx, sosSelectedChar);
    grid.appendChild(btn);
  });

  const p2Name = sosMode === "bot" ? "🤖 Bot" : "💖 Pembe";
  document.getElementById("sosBlueLbl").innerHTML = `💙 Mavi: <b>${sosBlueScore}</b>`;
  document.getElementById("sosPinkLbl").innerHTML = `${p2Name}: <b>${sosPinkScore}</b>`;

  const turnName = sosTurn === "blue" ? "💙 Mavi" : p2Name;
  document.getElementById("sosTurnLbl").innerText = `Sıra: ${turnName} (${sosSelectedChar})`;

  const isFull = sosBoard.every((v) => v !== "");
  const banner = document.getElementById("sosWinnerBanner");
  if(isFull){
    if(sosBlueScore > sosPinkScore){
      banner.innerText = `🏆 💙 Mavi Kazandı! (${sosBlueScore} - ${sosPinkScore})`;
    }else if(sosPinkScore > sosBlueScore){
      banner.innerText = `🏆 ${p2Name} Kazandı! (${sosPinkScore} - ${sosBlueScore})`;
    }else{
      banner.innerText = `🤝 Maç Berabere! (${sosBlueScore} - ${sosPinkScore})`;
    }
    banner.classList.remove("hidden");
  }else{
    banner.classList.add("hidden");
  }
}

async function handleSosMove(idx, charToPlace, isBotMove = false){
  if(sosBoard[idx] !== "") return;
  if(sosMode === "bot" && sosTurn === "pink" && !isBotMove) return;
  if(sosMode === "live" && sosTurn !== sosLiveSide) return;

  sosBoard[idx] = charToPlace;
  const newGroups = findNewSosGroupsAt(sosBoard, sosSize, idx);
  const gained = newGroups.length;
  if(gained > 0){
    const merged = new Set(sosHitCells);
    newGroups.forEach(grp => grp.forEach(cIdx => merged.add(cIdx)));
    sosHitCells = Array.from(merged);

    if(sosTurn === "blue") sosBlueScore += gained;
    else sosPinkScore += gained;
  }else{
    sosTurn = sosTurn === "blue" ? "pink" : "blue";
  }

  renderSosGrid();

  const isFull = sosBoard.every((v) => v !== "");
  if(isFull){
    triggerFireworks(6);
    spawnConfetti(26);
  }

  if(sosMode === "live" && sosLiveRoom){
    await fetch(sosRoomUrl(sosLiveRoom), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        board: sosBoard,
        hitCells: sosHitCells,
        blueScore: sosBlueScore,
        pinkScore: sosPinkScore,
        turn: sosTurn,
        size: sosSize
      })
    });
    return;
  }

  if(sosMode === "bot" && sosTurn === "pink" && !isFull){
    sosBotTimer = setTimeout(runSosBotTurn, 420);
  }
}

function runSosBotTurn(){
  if(sosMode !== "bot" || sosTurn !== "pink") return;
  const emptyIndices = [];
  sosBoard.forEach((v, i) => { if(v === "") emptyIndices.push(i); });
  if(emptyIndices.length === 0) return;

  for(const idx of emptyIndices){
    for(const ch of ["S", "O"]){
      sosBoard[idx] = ch;
      const gain = countNewSosAt(sosBoard, sosSize, idx);
      sosBoard[idx] = "";
      if(gain > 0){
        handleSosMove(idx, ch, true);
        return;
      }
    }
  }

  const pickIdx = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
  const pickCh = Math.random() > 0.45 ? "S" : "O";
  handleSosMove(pickIdx, pickCh, true);
}

async function startSosGame(){
  if(sosBotTimer){ clearTimeout(sosBotTimer); sosBotTimer = null; }
  sosBoard = Array(sosSize * sosSize).fill("");
  sosHitCells = [];
  sosBlueScore = 0;
  sosPinkScore = 0;
  sosTurn = "blue";
  renderSosGrid();

  if(sosMode === "live" && sosLiveRoom){
    await fetch(sosRoomUrl(sosLiveRoom), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        board: sosBoard, hitCells: [], blueScore: 0, pinkScore: 0, turn: "blue", size: sosSize
      })
    });
  }
}

async function joinSosLiveRoom(){
  const code = (document.getElementById("sosRoomCodeInput").value || "").trim().replace(/[^a-zA-Z0-9_-]/g, "");
  if(!code){
    document.getElementById("sosLiveStatusText").innerText = "Önce oda kodu yaz!";
    return;
  }
  sosLiveRoom = code;
  const res = await fetch(sosRoomUrl(code));
  const data = await res.json();
  if(!data){
    await startSosGame();
  }else{
    sosBoard = data.board || Array(sosSize * sosSize).fill("");
    sosHitCells = data.hitCells || [];
    sosBlueScore = data.blueScore || 0;
    sosPinkScore = data.pinkScore || 0;
    sosTurn = data.turn || "blue";
    sosSize = data.size || Math.round(Math.sqrt(sosBoard.length)) || 5;
    renderSosGrid();
  }
  document.getElementById("sosLiveStatusText").innerText = `Oda: ${code} · Canlı SOS Aktif`;
  if(sosLivePollTimer) clearInterval(sosLivePollTimer);
  sosLivePollTimer = setInterval(async () => {
    if(sosMode !== "live" || !sosLiveRoom) return;
    try{
      const r = await fetch(sosRoomUrl(sosLiveRoom));
      const d = await r.json();
      if(!d) return;
      sosBoard = d.board || sosBoard;
      sosHitCells = d.hitCells || [];
      sosBlueScore = d.blueScore || 0;
      sosPinkScore = d.pinkScore || 0;
      sosTurn = d.turn || "blue";
      sosSize = d.size || sosSize;
      renderSosGrid();
    }catch(_e){}
  }, 900);
}