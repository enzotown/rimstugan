/* Rimstugan — hitta två ord som låter lika.
   Kotten sitter i stugan med en tavla på väggen: "Vad rimmar på sol?" Under tavlan ligger
   tre kort. Barnet trycker på det kort vars ord rimmar. Rätt kort: båda orden sägs högt och
   paret hamnar på hyllan (en stjärna). Fel kort: ett vänligt skak, "Nästan, prova igen", och
   efter två försök lyser rätt kort. Sex par → fest, där varje par kan tryckas och läsas upp.
   Tränar: fonologisk medvetenhet — rim (Lgr22: språk och kommunikation, bokstäver och ljud).
   Ingen förlust, ingen tidspress, ingen text att läsa. Allt ritas i canvas. */
'use strict';

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

/* Skolappar's snippet (class mode): one game of six rhymes is a round; its result is the share
   of the rhymes found at the first try. */
const report = (name, value) => window.skolappar?.event(name, value);
let forstaForsok = 0;

const COL = {
  ink: '#3f3a34', dim: '#7d766c', cream: '#fffaf3', paper: '#fffdf7',
  wall1: '#f8ead0', wall2: '#efd7b0', plank: 'rgba(150,113,70,.16)',
  floor1: '#d9b184', floor2: '#c79c6c',
  rug: '#e8a9a0', rugD: '#cf8c84',
  wood: '#c39a63', woodD: '#9a7038', woodL: '#e0c398',
  mint: '#7bcbb6', mintD: '#4fae94',
  coral: '#ef8064', coralD: '#c9553f',
  star: '#f7c948', starD: '#dfa616',
  sky: '#cfe8f2', pine: '#6d9a63', pineD: '#527a4a'
};

/* ---------------- ord och rimpar ---------------- */
/* Varje par rimmar på riktigt. Frågan ställs från ena sidan, rätt svar är den andra. */
const PAR = [
  ['sol', 'stol'],
  ['katt', 'hatt'],
  ['mus', 'hus'],
  ['ko', 'sko'],
  ['boll', 'troll'],
  ['bil', 'pil'],
  ['tåg', 'våg'],
  ['häst', 'väst'],
  ['kaka', 'fika']
];
const ORD = {};
PAR.forEach(([a, b]) => { ORD[a] = a; ORD[b] = b; });

/* ---------------- tillstånd ---------------- */
let W = 0, H = 0, DPR = 1, T0 = performance.now();
const L = {};
const G = {
  screen: 'intro', runda: 0, stjarnor: 0, rundor: [], shelf: [], val: null,
  fel: 0, felOrd: null, felT: -9, hintOrd: null, hintT: -9,
  rattT: -9, until: 0, t: 0, free: null, freeT: -9, pop: -9, press: null,
  hits: [], conf: [], dans: 0, startT: 0
};
window.__errs = [];

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function rundaNu() { return G.rundor[Math.min(G.runda, G.rundor.length - 1)]; }
function targetNu() { return rundaNu().target; }

/* ---------------- canvas och layout ---------------- */
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2.5);
  W = Math.max(300, window.innerWidth || 300);
  H = Math.max(300, window.innerHeight || 300);
  cv.width = Math.round(W * DPR);
  cv.height = Math.round(H * DPR);
  cv.style.width = W + 'px';
  cv.style.height = H + 'px';
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  layout();
}

function layout() {
  L.portrait = H >= W;
  L.starR = clamp(Math.min(W, H) * 0.014, 6, 12);
  L.titleFs = clamp(Math.min(W * 0.042, H * 0.048), 15, 28);
  L.topY = Math.max(16, H * 0.042);
  L.floorY = H * 0.885;

  // tavlan med ordet som ska rimmas på
  L.tavW = Math.min(W * 0.40, H * 0.27, 290);
  L.tavH = L.tavW * 1.10;
  L.tavY = L.topY + L.titleFs * 0.9 + L.tavH * 0.5 + 6;
  L.spkR = clamp(Math.min(W, H) * 0.048, 24, 40);

  // tre kort
  L.cs = Math.min(W * 0.27, H * 0.285, 225);
  L.ch = L.cs * 1.16;
  L.cgap = Math.min(W * 0.034, 26);
  L.cheadY = L.tavY + L.tavH / 2 + Math.max(12, H * 0.02);   // överkant på kortraden
  L.cy = L.cheadY + L.ch * 0.5;
  L.cx = (i) => W / 2 + (i - 1) * (L.cs + L.cgap);

  // hyllan
  L.shelfX0 = W * 0.30;
  L.shelfX1 = W - Math.max(10, W * 0.02);
  L.shelfY = L.floorY - Math.min(H * 0.03, 22);
  L.shelfIcon = Math.min((L.shelfX1 - L.shelfX0) / 6 / 3.0, H * 0.048);

  // Kotten
  L.kW = Math.min(W * 0.20, H * 0.235);
  L.kX = Math.max(L.kW * 0.46, W * 0.135);
  L.kFeet = H * 0.995;

  L.lblFs = clamp(L.cs * 0.15, 13, 26);
}

/* ---------------- små hjälpare ---------------- */
function rr(x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function el(x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.4, rx), Math.max(0.4, ry), 0, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill();
}
function tri(a, b, c, fill) {
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function setFont(fs) { ctx.font = 'bold ' + fs.toFixed(1) + 'px ui-rounded, "Trebuchet MS", system-ui, sans-serif'; }
function mw(str, fs) { setFont(fs); return ctx.measureText(str).width; }
function text(str, x, y, fs, col, align) {
  setFont(fs);
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = col || COL.ink;
  ctx.fillText(str, x, y);
}
function fitFont(str, fs, maxW, min) {
  let f = fs;
  while (mw(str, f) > maxW && f > min) f -= 0.5;
  return f;
}
function starPath(x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const rad = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}
function star(x, y, r, fill, stroke) {
  starPath(x, y, r);
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1, r * 0.15); ctx.stroke(); }
}

/* ---------------- ljud ---------------- */
let actx = null;
function audio() {
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } }
  if (actx && actx.state === 'suspended') actx.resume().catch(() => {});
  return actx;
}
function tone(freq, dur, type, vol, delay, slideTo) {
  const a = actx; if (!a) return;
  const t0 = a.currentTime + (delay || 0);
  const o = a.createOscillator(), g = a.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol || 0.05, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(a.destination);
  o.start(t0); o.stop(t0 + dur + 0.03);
}
const SND = {
  tryck: () => tone(520, 0.07, 'sine', 0.028),
  ratt: () => { [784, 988, 1319].forEach((f, i) => tone(f, 0.16, 'triangle', 0.05, i * 0.07)); },
  fel: () => { tone(400, 0.12, 'sine', 0.03, 0, 300); tone(300, 0.14, 'sine', 0.022, 0.11, 230); },
  hint: () => { tone(880, 0.1, 'sine', 0.03); tone(1174, 0.12, 'sine', 0.03, 0.12); },
  win: () => { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.3, 'triangle', 0.05, i * 0.11)); }
};

/* ---------------- röst ---------------- */

function speak(str, now) {
  /* rösten är en inspelad mp3-fil (Shipholm TTS) – saknas den är appen tyst */
  if (!str) return;
  if (window.__rost && window.__rost(str)) return;
}

/* ---------------- tecknade saker (ruta -50..50) ---------------- */
const RITA = {
  sol() {
    ctx.strokeStyle = '#f0b62e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 30, Math.sin(a) * 30);
      ctx.lineTo(Math.cos(a) * 44, Math.sin(a) * 44);
      ctx.stroke();
    }
    el(0, 0, 24, 24, '#f7c948');
    el(-6, -6, 9, 8, '#ffe38a');
  },
  stol() {
    // a chair seen from the front: back with a top rail and a slat, a seat, four legs
    ctx.fillStyle = COL.woodD;
    rr(-20, 18, 7, 22, 3); ctx.fill(); rr(13, 18, 7, 22, 3); ctx.fill();
    ctx.fillStyle = COL.wood;
    rr(-24, -40, 8, 54, 4); ctx.fill(); rr(16, -40, 8, 54, 4); ctx.fill();
    rr(-26, -42, 52, 11, 5); ctx.fill();
    rr(-22, -20, 44, 7, 3); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-24, 8); ctx.lineTo(24, 8); ctx.lineTo(32, 22); ctx.lineTo(-32, 22); ctx.closePath(); ctx.fill();
    rr(-32, 20, 64, 6, 3); ctx.fillStyle = COL.woodD; ctx.fill();
    ctx.fillStyle = COL.wood;
    rr(-31, 24, 8, 22, 3); ctx.fill(); rr(23, 24, 8, 22, 3); ctx.fill();
  },
  katt() {
    el(0, 16, 25, 18, '#c9a17e');
    ctx.strokeStyle = '#b48c69'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(20, 20); ctx.quadraticCurveTo(44, 14, 34, -6); ctx.stroke();
    el(0, -14, 21, 19, '#d6ad88');
    tri([-20, -22], [-14, -46], [-2, -26], '#d6ad88');
    tri([20, -22], [14, -46], [2, -26], '#d6ad88');
    tri([-17, -24], [-14, -38], [-6, -26], '#e8b3a8');
    tri([17, -24], [14, -38], [6, -26], '#e8b3a8');
    el(-8, -16, 3.4, 4, COL.ink); el(8, -16, 3.4, 4, COL.ink);
    el(0, -8, 3, 2.4, '#c9756e');
    ctx.strokeStyle = '#8d6a4c'; ctx.lineWidth = 2;
    [-1, 1].forEach(s => {
      ctx.beginPath(); ctx.moveTo(s * 6, -8); ctx.lineTo(s * 24, -12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 6, -6); ctx.lineTo(s * 24, -4); ctx.stroke();
    });
  },
  hatt() {
    el(0, 26, 40, 9, '#8f6a9c');
    rr(-23, -34, 46, 58, 8); ctx.fillStyle = '#a97fb5'; ctx.fill();
    ctx.fillStyle = '#f3d36a';
    rr(-23, -2, 46, 11, 3); ctx.fill();
    el(0, -34, 23, 7, '#a97fb5');
  },
  mus() {
    ctx.strokeStyle = '#b9aeb2'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(20, 18); ctx.quadraticCurveTo(40, 22, 30, -8); ctx.stroke();
    el(2, 14, 24, 15, '#b9b3b8');
    el(-16, 2, 13, 13, '#c7c1c6');
    el(-24, -8, 9, 9, '#c7c1c6');
    el(8, 15, 16, 10, '#d3cdd2');
    el(-20, 0, 2.6, 3, COL.ink);
    el(-29, 6, 3, 2.6, '#e895a0');
  },
  hus() {
    ctx.fillStyle = '#f7ece0';
    rr(-30, -6, 60, 44, 3); ctx.fill();
    tri([-38, -4], [0, -42], [38, -4], COL.coralD);
    rr(-9, 14, 18, 24, 3); ctx.fillStyle = '#a9793f'; ctx.fill();
    el(4, 26, 1.8, 1.8, COL.star);
    rr(10, 2, 14, 12, 2); ctx.fillStyle = '#bfe0e8'; ctx.fill();
    ctx.strokeStyle = '#f7ece0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(17, 2); ctx.lineTo(17, 14); ctx.moveTo(10, 8); ctx.lineTo(24, 8); ctx.stroke();
  },
  ko() {
    rr(-26, -4, 52, 32, 10); ctx.fillStyle = '#fbf7f2'; ctx.fill();
    ctx.strokeStyle = '#8a7f75'; ctx.lineWidth = 2.5; ctx.stroke();
    el(-14, 6, 9, 7, '#4a423c'); el(8, 16, 8, 6, '#4a423c'); el(20, 2, 6, 5, '#4a423c');
    rr(-40, -18, 24, 24, 8); ctx.fillStyle = '#fbf7f2'; ctx.fill();
    ctx.strokeStyle = '#8a7f75'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#e8d7c2';
    rr(-40, -22, 24, 8, 4); ctx.fill();
    tri([-38, -22], [-42, -34], [-32, -24], '#d8c7ae');
    tri([-20, -22], [-16, -34], [-24, -24], '#d8c7ae');
    el(-34, -6, 3, 3.4, COL.ink); el(-24, -6, 3, 3.4, COL.ink);
    el(-31, 4, 7, 5, '#f0b7bd');
    el(-24, 4, 2, 1.6, COL.ink); el(-38, 4, 2, 1.6, COL.ink);
    ctx.fillStyle = '#4a423c';
    [-20, -8, 12, 22].forEach(x => { rr(x, 26, 7, 18, 3); ctx.fill(); });
    el(4, 26, 8, 6, '#f0b7bd');
    ctx.strokeStyle = '#8a7f75'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(26, 2); ctx.quadraticCurveTo(36, 8, 34, 24); ctx.stroke();
    el(34, 26, 3.5, 4.5, '#4a423c');
  },
  sko() {
    // sula
    ctx.fillStyle = '#4a423c';
    rr(-42, 26, 84, 11, 5); ctx.fill();
    // överdel med rundad tå
    ctx.beginPath();
    ctx.moveTo(-36, 30);
    ctx.lineTo(-36, 2);
    ctx.quadraticCurveTo(-36, -6, -26, -6);
    ctx.lineTo(-10, -6);
    ctx.quadraticCurveTo(6, -4, 16, 8);
    ctx.quadraticCurveTo(34, 14, 41, 26);
    ctx.lineTo(-36, 30);
    ctx.closePath();
    ctx.fillStyle = '#c9614f'; ctx.fill();
    // tåkappa
    ctx.beginPath();
    ctx.moveTo(16, 8); ctx.quadraticCurveTo(34, 14, 41, 26); ctx.lineTo(10, 26);
    ctx.closePath(); ctx.fillStyle = '#e0d3c2'; ctx.fill();
    // snören
    ctx.strokeStyle = '#fffaf3'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(-16 + i * 9, 2); ctx.lineTo(-10 + i * 9, 14); ctx.stroke();
    }
    // krage bak
    ctx.strokeStyle = '#a84b3c'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(-30, -2, 8, 3.4, 5.8); ctx.stroke();
  },
  boll() {
    el(0, 2, 34, 34, '#d9553f');
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 2, 34, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#fffaf3';
    ctx.beginPath(); ctx.moveTo(0, 2); ctx.arc(0, 2, 38, -1.05, 0.15); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, 2); ctx.arc(0, 2, 38, 1.25, 2.45); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7bcbb6';
    ctx.beginPath(); ctx.moveTo(0, 2); ctx.arc(0, 2, 38, 2.75, 3.95); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.beginPath(); ctx.arc(0, 2, 34, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(120,80,60,.35)'; ctx.lineWidth = 2.5; ctx.stroke();
    el(-12, -14, 9, 5, 'rgba(255,255,255,.55)');
  },
  troll() {
    // svans
    ctx.strokeStyle = '#7d9d5b'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(16, 30); ctx.quadraticCurveTo(34, 30, 32, 12); ctx.stroke();
    // kropp och fötter
    el(0, 24, 18, 15, '#8fb36a');
    ctx.fillStyle = '#6e9450';
    rr(-15, 34, 13, 12, 4); ctx.fill(); rr(3, 34, 13, 12, 4); ctx.fill();
    // öron
    el(-24, -8, 8, 6, '#9cc077'); el(24, -8, 8, 6, '#9cc077');
    // huvud
    el(0, -6, 25, 22, '#9cc077');
    // hår
    ctx.strokeStyle = '#4f7a3c'; ctx.lineWidth = 5;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(i * 9, -22); ctx.lineTo(i * 12, -40); ctx.stroke();
    }
    // ögon och stor näsa
    el(-9, -13, 3.6, 4.2, COL.ink); el(9, -13, 3.6, 4.2, COL.ink);
    el(0, 1, 8, 7, '#b7d18c');
    el(-2, -1, 2.2, 1.8, '#8fb36a'); el(2, -1, 2.2, 1.8, '#8fb36a');
    ctx.strokeStyle = '#3f6b34'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 8, 9, 0.25, Math.PI - 0.25); ctx.stroke();
  },
  bil() {
    ctx.fillStyle = '#5f97c9';
    rr(-36, -2, 72, 26, 8); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-18, -2); ctx.lineTo(-10, -20); ctx.lineTo(14, -20); ctx.lineTo(22, -2);
    ctx.closePath(); ctx.fillStyle = '#5f97c9'; ctx.fill();
    rr(-9, -17, 20, 13, 3); ctx.fillStyle = '#d6ecf6'; ctx.fill();
    el(-20, 24, 10, 10, '#3a3632'); el(-20, 24, 4, 4, '#d8d2cb');
    el(20, 24, 10, 10, '#3a3632'); el(20, 24, 4, 4, '#d8d2cb');
    el(32, 7, 3.6, 3, '#ffe38a');
  },
  pil() {
    ctx.strokeStyle = '#c39a63'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-22, 12); ctx.lineTo(20, 12); ctx.stroke();
    tri([20, -4], [46, 12], [20, 28], '#ef8064');
    tri([26, 4], [38, 12], [26, 20], '#c9553f');
    // fjädrar: tre smala, bakåtriktade flikar
    ctx.fillStyle = '#f0e2cf';
    tri([-20, 12], [-42, 0], [-24, 8], '#f0e2cf');
    tri([-20, 12], [-44, 16], [-24, 16], '#e6d4bb');
    tri([-20, 12], [-40, 26], [-22, 17], '#f0e2cf');
    ctx.strokeStyle = '#b3906a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-20, 12); ctx.lineTo(-40, 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-20, 12); ctx.lineTo(-38, 24); ctx.stroke();
  },
  tåg() {
    ctx.fillStyle = '#c9614f';
    rr(-34, -6, 52, 30, 6); ctx.fill();
    rr(-34, -32, 24, 26, 5); ctx.fillStyle = '#a84b3c'; ctx.fill();
    rr(-30, -28, 16, 12, 3); ctx.fillStyle = '#d6ecf6'; ctx.fill();
    ctx.fillStyle = '#3a3632';
    rr(14, -12, 16, 8, 3); ctx.fill();
    el(-22, 28, 9, 9, '#3a3632'); el(0, 28, 9, 9, '#3a3632'); el(20, 28, 9, 9, '#3a3632');
    el(-16, -20, 7, 7, '#e8e2da'); el(-4, -32, 6, 6, '#f0ebe4');
  },
  våg() {
    ctx.fillStyle = '#5aa2cf';
    ctx.beginPath();
    ctx.moveTo(-44, 20);
    ctx.quadraticCurveTo(-22, -4, 0, 12);
    ctx.quadraticCurveTo(22, 28, 44, 2);
    ctx.lineTo(44, 40); ctx.lineTo(-44, 40); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8ec7e4';
    ctx.beginPath();
    ctx.moveTo(-44, 28);
    ctx.quadraticCurveTo(-22, 8, 0, 24);
    ctx.quadraticCurveTo(22, 40, 44, 14);
    ctx.lineTo(44, 40); ctx.lineTo(-44, 40); ctx.closePath(); ctx.fill();
    el(0, 8, 5, 5, '#eaf6fb'); el(-30, 20, 4, 4, '#eaf6fb');
  },
  häst() {
    ctx.fillStyle = '#b98a5e';
    rr(-28, -2, 50, 30, 12); ctx.fill();
    rr(-42, -30, 22, 34, 9); ctx.fill();
    el(-36, -34, 12, 9, '#c99a6b');
    tri([-44, -40], [-40, -50], [-34, -40], '#a87b52');
    ctx.fillStyle = '#5f432a';
    rr(-36, -28, 8, 12, 3); ctx.fill();
    el(-32, -32, 2.8, 3.2, COL.ink);
    ctx.strokeStyle = '#7d5732'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(-32, -18); ctx.stroke();
    ctx.fillStyle = '#a87b52';
    [-24, -12, 10, 20].forEach(x => { rr(x, 24, 7, 18, 3); ctx.fill(); });
    ctx.strokeStyle = '#7d5732'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(22, 2); ctx.quadraticCurveTo(40, 8, 34, 34); ctx.stroke();
    el(-4, 8, 12, 8, '#c99a6b');
  },
  väst() {
    // väst med ärmhål och v-ringning (tank top-form)
    ctx.fillStyle = '#6f8f5f';
    ctx.beginPath();
    ctx.moveTo(-26, -32);
    ctx.lineTo(-34, -22);
    ctx.lineTo(-32, 38);
    ctx.lineTo(32, 38);
    ctx.lineTo(34, -22);
    ctx.lineTo(26, -32);
    ctx.lineTo(14, -30);
    ctx.quadraticCurveTo(10, -2, 0, 6);
    ctx.quadraticCurveTo(-10, -2, -14, -30);
    ctx.closePath();
    ctx.fill();
    // ljus kant runt hals och ärmhål
    ctx.strokeStyle = '#f3d36a'; ctx.lineWidth = 4; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-14, -30); ctx.quadraticCurveTo(-10, -2, 0, 6);
    ctx.quadraticCurveTo(10, -2, 14, -30);
    ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-30, 6); ctx.quadraticCurveTo(-38, 2, -34, -18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(30, 6); ctx.quadraticCurveTo(38, 2, 34, -18); ctx.stroke();
    // knappar
    ctx.fillStyle = '#f3d36a';
    el(0, 16, 3.4, 3.4); el(0, 28, 3.4, 3.4);
    // ficka
    ctx.strokeStyle = 'rgba(60,90,50,.55)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-16, 20); ctx.lineTo(16, 20); ctx.stroke();
  },
  kaka() {
    ctx.fillStyle = '#e5b487';
    rr(-34, 2, 68, 34, 6); ctx.fill();
    ctx.fillStyle = '#f8e3c8';
    rr(-34, 10, 68, 8, 4); ctx.fill();
    ctx.fillStyle = '#f2f0e8';
    rr(-34, -14, 68, 18, 7); ctx.fill();
    ctx.fillStyle = '#f2f0e8';
    for (let i = 0; i < 5; i++) el(-28 + i * 14, 3, 8, 8, '#f2f0e8');
    el(0, -20, 8, 7, '#c94b48');
    ctx.strokeStyle = '#5d8a4a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(2, -34); ctx.stroke();
    ctx.fillStyle = '#f2f0e8';
    for (let i = 0; i < 4; i++) el(-24 + i * 16, -6, 2.6, 2.6, '#ef8064');
  },
  fika() {
    el(0, 34, 32, 7, '#e2d6c6');
    ctx.fillStyle = '#fffaf3';
    rr(-24, 0, 48, 34, 8); ctx.fill();
    el(6, 18, 14, 12, '#8a5a34');
    ctx.strokeStyle = '#fffaf3'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(26, 14, 12, -1.2, 1.2); ctx.stroke();
    ctx.strokeStyle = 'rgba(140,120,100,.55)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    [0, 1].forEach(k => {
      ctx.beginPath();
      ctx.moveTo(-10 + k * 14, -12);
      ctx.quadraticCurveTo(-16 + k * 14, -22, -10 + k * 14, -32);
      ctx.stroke();
    });
    el(40, 30, 11, 8, '#e0b070');
    el(40, 26, 8, 4, '#c98f4e');
  }
};

function drawOrd(ord, x, y, s) {
  const fn = RITA[ord];
  if (!fn) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 100, s / 100);
  fn();
  ctx.restore();
}

/* ---------------- rummet ---------------- */
function drawRoom() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, COL.wall1); g.addColorStop(1, COL.wall2);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // panelbrädor
  ctx.strokeStyle = COL.plank; ctx.lineWidth = 2;
  const step = Math.max(54, H * 0.09);
  for (let y = step, r = 0; y < L.floorY; y += step, r++) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    for (let x = (r % 2 ? 0 : W * 0.25); x < W; x += W * 0.5) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - step); ctx.stroke();
    }
  }

  // golv
  ctx.fillStyle = COL.floor1; ctx.fillRect(0, L.floorY, W, H - L.floorY);
  ctx.strokeStyle = 'rgba(120,80,45,.18)'; ctx.lineWidth = 2;
  for (let x = 0; x < W; x += W * 0.17) {
    ctx.beginPath(); ctx.moveTo(x, L.floorY); ctx.lineTo(x - W * 0.04, H); ctx.stroke();
  }

  // fönster uppe till vänster, under rubriken
  const ww = Math.min(W * 0.13, 110), wh = ww * 0.86;
  const wx = Math.max(12, W * 0.035), wy = Math.max(80, L.topY + L.titleFs * 1.35);
  rr(wx, wy, ww, wh, 6); ctx.fillStyle = COL.woodD; ctx.fill();
  rr(wx + 5, wy + 5, ww - 10, wh - 10, 4); ctx.fillStyle = COL.sky; ctx.fill();
  ctx.fillStyle = COL.pine;
  tri([wx + ww * 0.2, wy + wh * 0.72], [wx + ww * 0.42, wy + wh * 0.22], [wx + ww * 0.62, wy + wh * 0.72], COL.pine);
  tri([wx + ww * 0.5, wy + wh * 0.78], [wx + ww * 0.72, wy + wh * 0.36], [wx + ww * 0.92, wy + wh * 0.78], COL.pineD);
  ctx.fillStyle = '#eaf4d6'; ctx.fillRect(wx + 5, wy + wh * 0.72, ww - 10, wh * 0.2);
  ctx.strokeStyle = COL.woodD; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy + 5); ctx.lineTo(wx + ww / 2, wy + wh - 5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(wx + 5, wy + wh / 2); ctx.lineTo(wx + ww - 5, wy + wh / 2); ctx.stroke();

  // matta
  el(W * 0.5, H * 0.955, W * 0.30, H * 0.045, COL.rug);
  el(W * 0.5, H * 0.955, W * 0.24, H * 0.033, COL.rugD);
  el(W * 0.5, H * 0.955, W * 0.17, H * 0.022, '#f0c8c0');
}

function drawTopBar() {
  const fs = L.titleFs;
  text('Rimstugan', Math.max(80, W * 0.02) + mw('Rimstugan', fs) / 2, L.topY, fs, '#8a6a45', 'center');
  // stjärnrad uppe till höger
  const n = 6, gap = L.starR * 2.5;
  const x0 = W - Math.max(12, W * 0.02) - L.starR - (n - 1) * gap;
  for (let i = 0; i < n; i++) {
    const fylld = i < G.stjarnor;
    star(x0 + i * gap, L.topY, L.starR, fylld ? COL.star : 'rgba(255,250,243,.85)',
      fylld ? COL.starD : 'rgba(160,135,100,.45)');
  }
}

/* kort med bild och ord */
function drawCard(x, y, w, h, ord, opt) {
  opt = opt || {};
  const sh = opt.shake ? Math.sin(G.t * 34) * 9 * Math.min(1, opt.shake) : 0;
  const sc = opt.scale || 1;
  ctx.save();
  ctx.translate(x + sh, y);
  ctx.scale(sc, sc);
  const glow = opt.glow;
  if (glow) {
    ctx.shadowColor = 'rgba(247,201,72,.95)';
    ctx.shadowBlur = 26 + 10 * Math.sin(G.t * 5);
  }
  rr(-w / 2, -h / 2, w, h, Math.min(20, w * 0.1));
  ctx.fillStyle = opt.miss ? '#fdf1ec' : COL.paper;
  ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
  ctx.lineWidth = Math.max(2, w * 0.018);
  ctx.strokeStyle = glow ? COL.starD : (opt.miss ? COL.coral : 'rgba(150,120,85,.45)');
  ctx.stroke();

  const picS = Math.min(w * 0.62, h * 0.56);
  drawOrd(ord, 0, -h * 0.10, picS);
  const fs = fitFont(ord, Math.min(w * 0.22, h * 0.15), w * 0.82, 12);
  text(ord, 0, h * 0.32, fs, COL.ink, 'center');
  ctx.restore();
}

function drawTavla() {
  const w = L.tavW, h = L.tavH, x = W / 2, y = L.tavY;
  const ord = G.screen === 'spel' ? targetNu() : 'sol';
  rr(x - w / 2 - 8, y - h / 2 - 8, w + 16, h + 16, 16);
  ctx.fillStyle = COL.woodD; ctx.fill();
  rr(x - w / 2, y - h / 2, w, h, 12);
  ctx.fillStyle = COL.paper; ctx.fill();
  const picS = Math.min(w * 0.60, h * 0.54);
  drawOrd(ord, x, y - h * 0.09, picS);
  const fs = fitFont(ord, Math.min(w * 0.22, h * 0.16), w * 0.8, 12);
  text(ord, x, y + h * 0.30, fs, COL.ink, 'center');

  // högtalarknapp (säg ordet igen)
  const r = L.spkR;
  const sx = Math.min(x + w / 2 + r + 10, W - r - 6);
  const sy = y;
  el(sx, sy, r, r, COL.mintD);
  el(sx, sy, r * 0.86, r * 0.86, COL.mint);
  drawSpeaker(sx - r * 0.1, sy, r * 0.62);
  G.hits.push({ id: 'spk', x: sx, y: sy, r: r * 1.12 });
}

function drawSpeaker(cx, cy, s) {
  ctx.fillStyle = COL.cream;
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.5, cy - s * 0.22);
  ctx.lineTo(cx - s * 0.2, cy - s * 0.22);
  ctx.lineTo(cx + s * 0.1, cy - s * 0.52);
  ctx.lineTo(cx + s * 0.1, cy + s * 0.52);
  ctx.lineTo(cx - s * 0.2, cy + s * 0.22);
  ctx.lineTo(cx - s * 0.5, cy + s * 0.22);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = COL.cream; ctx.lineWidth = Math.max(2, s * 0.14); ctx.lineCap = 'round';
  [0.55, 0.9].forEach((k, i) => {
    ctx.beginPath();
    ctx.arc(cx + s * 0.18, cy, s * k, -0.8, 0.8);
    ctx.stroke();
  });
}

/* hyllan med fångade par */
function drawShelf() {
  const y = L.shelfY, x0 = L.shelfX0, x1 = L.shelfX1;
  rr(x0 - 6, y - L.shelfIcon * 0.75, x1 - x0 + 12, L.shelfIcon * 0.75 + 10, 6);
  ctx.fillStyle = 'rgba(196,150,98,.55)'; ctx.fill();
  ctx.fillStyle = COL.woodD;
  ctx.fillRect(x0 - 10, y + 8, x1 - x0 + 20, Math.max(6, H * 0.012));

  const perPar = (x1 - x0) / 6;
  for (let i = 0; i < 6; i++) {
    const cx = x0 + perPar * (i + 0.5);
    const par = G.shelf[i];
    const s = L.shelfIcon;
    if (par) {
      const pop = (G.pop > -9 && G.pop < 0.6 && i === G.shelf.length - 1) ? 1 + 0.35 * Math.sin(Math.min(1, G.pop / 0.35) * Math.PI) : 1;
      drawOrd(par[0], cx - s * 0.52, y - s * 0.5, s * pop);
      drawOrd(par[1], cx + s * 0.52, y - s * 0.5, s * pop);
      ctx.strokeStyle = 'rgba(196,120,100,.35)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx, y - s * 1.0); ctx.lineTo(cx, y - s * 0.06); ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(150,120,85,.28)'; ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      rr(cx - s * 1.05, y - s * 1.02, s * 2.1, s * 0.95, 5); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}

function drawKotten(x, feet, w, mood) {
  const bob = Math.sin(G.t * (mood === 'dans' ? 7 : 2.4)) * (mood === 'dans' ? 7 : 2);
  el(x, feet + 2, w * 0.34, w * 0.075, 'rgba(90,70,45,.16)');
  try {
    KOTTEN.drawAtFeet(ctx, x, feet + bob, w, { mood: mood });
  } catch (e) { window.__errs.push('kotten:' + e.message); }
}

/* ---------------- skärmar ---------------- */
function drawIntro() {
  drawRoom();
  drawTopBar();
  const cx = W / 2;
  const cardW = Math.min(W * 0.62, 520);
  const s = Math.min(cardW * 0.30, H * 0.24);
  drawOrd('sol', cx - cardW * 0.24, H * 0.235, s);
  drawOrd('stol', cx + cardW * 0.24, H * 0.235, s);
  ctx.strokeStyle = COL.coral; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, H * 0.235, s * 0.60, 0.1, 1.5); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, H * 0.235, s * 0.60, 1.7, 3.05); ctx.stroke();

  const fs = clamp(Math.min(W, H) * 0.075, 24, 44);
  text('Rimstugan', cx, H * 0.455, fs, COL.ink, 'center');
  const fs2 = clamp(Math.min(W, H) * 0.038, 14, 22);
  text('hitta två ord som låter lika', cx, H * 0.455 + fs * 0.95, fs2, COL.dim, 'center');

  const r = clamp(Math.min(W, H) * 0.095, 40, 60);
  const by = H * 0.735;
  el(cx, by, r, r, COL.mintD);
  el(cx, by, r * 0.9, r * 0.9, COL.mint);
  const ps = r * 0.52;
  tri([cx - ps * 0.35, by - ps * 0.55], [cx - ps * 0.35, by + ps * 0.55], [cx + ps * 0.6, by], COL.cream);
  G.hits.push({ id: 'start', x: cx, y: by, r: r * 1.15 });

  drawKotten(Math.max(L.kW * 0.5 + 12, W * 0.15), H * 0.985, L.kW * 0.9, 'glad');
}

function drawSpel() {
  drawRoom();
  drawTopBar();
  drawTavla();

  for (let i = 0; i < 3; i++) {
    const ord = rundaNu().val[i];
    const x = L.cx(i), y = L.cy;
    const vald = G.val === ord;
    const miss = G.felOrd === ord && G.t - G.felT < 0.7;
    const opt = {
      glow: vald || G.hintOrd === ord,
      miss: miss,
      shake: miss ? 1 - (G.t - G.felT) / 0.7 : 0,
      scale: vald ? 1 + 0.06 * Math.min(1, (G.t - G.rattT) / 0.25) : 1
    };
    drawCard(x, y, L.cs, L.ch, ord, opt);
    G.hits.push({ id: ord, x: x, y: y, w: L.cs, h: L.ch });
  }

  drawShelf();
  drawKotten(L.kX, L.kFeet, L.kW, G.val ? 'glad' : 'glad');

  // beröm
  if (G.val) {
    const a = Math.min(1, (G.t - G.rattT) * 3);
    ctx.globalAlpha = a;
    const by = Math.max(L.cy + L.ch / 2 + 26, L.shelfY - L.shelfIcon * 2.6);
    const fs = clamp(Math.min(W, H) * 0.05, 18, 30);
    text(rundaNu().target + ' + ' + rundaNu().rhyme + '!', W / 2, by, fs, '#4f8d5c', 'center');
    ctx.globalAlpha = 1;
  }
  drawConfetti();
}

function drawFest() {
  drawRoom();
  drawTopBar();
  const fs = clamp(Math.min(W, H) * 0.062, 22, 40);
  text('Alla rim i stugan!', W / 2, L.topY + fs * 1.15, fs, COL.ink, 'center');

  const cols = 3, rows = 2;
  const cw = Math.min(W * 0.28, H * 0.26, 250);
  const chh = cw * 0.62;
  const gx = Math.min(W * 0.03, 18), gy = chh * 0.30;
  const x0 = W / 2 - (cw + gx) * 1.5 + gx / 2;
  const y0 = L.topY + fs * 2.1;
  for (let i = 0; i < G.shelf.length && i < 6; i++) {
    const c = i % cols, r = Math.floor(i / cols);
    const x = x0 + c * (cw + gx) + cw / 2;
    const y = y0 + r * (chh + gy) + chh / 2;
    const dy = Math.sin(G.t * 2 + i) * 2;
    rr(x - cw / 2, y - chh / 2 + dy, cw, chh, 14);
    ctx.fillStyle = COL.paper; ctx.fill();
    ctx.strokeStyle = 'rgba(150,120,85,.4)'; ctx.lineWidth = 2; ctx.stroke();
    const s = chh * 0.42;
    const lab = Math.min(chh * 0.14, 18);
    drawOrd(G.shelf[i][0], x - cw * 0.20, y - chh * 0.08 + dy, s);
    drawOrd(G.shelf[i][1], x + cw * 0.20, y - chh * 0.08 + dy, s);
    text(G.shelf[i][0], x - cw * 0.20, y + chh * 0.30 + dy, lab, COL.dim, 'center');
    text(G.shelf[i][1], x + cw * 0.20, y + chh * 0.30 + dy, lab, COL.dim, 'center');
    G.hits.push({ id: 'free:' + i, x: x, y: y, w: cw, h: chh });
  }

  // spela igen
  const r = clamp(Math.min(W, H) * 0.075, 34, 52);
  const bx = Math.min(W - r - 16, W * 0.86), by = H * 0.885;
  el(bx, by, r, r, COL.coralD);
  el(bx, by, r * 0.9, r * 0.9, COL.coral);
  ctx.strokeStyle = COL.cream; ctx.lineWidth = Math.max(3, r * 0.16); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(bx, by, r * 0.42, -0.9, 2.3); ctx.stroke();
  tri([bx + r * 0.30, by - r * 0.52], [bx + r * 0.62, by - r * 0.30], [bx + r * 0.26, by - r * 0.14], COL.cream);
  G.hits.push({ id: 'igen', x: bx, y: by, r: r * 1.2 });
  const lab = clamp(Math.min(W, H) * 0.03, 11, 16);
  text('igen', bx, by + r * 1.35, lab, COL.dim, 'center');

  drawKotten(L.kX * 0.75, L.kFeet, L.kW * 0.8, 'dans');
  drawConfetti();
}

function drawConfetti() {
  for (const c of G.conf) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.a);
    ctx.fillStyle = c.col;
    ctx.fillRect(-c.s / 2, -c.s / 4, c.s, c.s / 2);
    ctx.restore();
  }
}

/* granskningsläge: ?ord=1 ritar alla ord i ett rutnät (bara för test) */
const GRID = /[?&]ord=1/.test(location.search);
function drawGrid() {
  ctx.fillStyle = COL.cream; ctx.fillRect(0, 0, W, H);
  const ord = Object.keys(ORD);
  const cols = W >= H ? 6 : 3;
  const rows = Math.ceil(ord.length / cols);
  const cw = W / cols, chh = H / rows;
  ord.forEach((o, i) => {
    const x = (i % cols) * cw + cw / 2;
    const y = Math.floor(i / cols) * chh + chh / 2;
    drawOrd(o, x, y - chh * 0.06, Math.min(cw, chh) * 0.62);
    text(o, x, y + chh * 0.36, Math.min(cw * 0.12, 22), COL.ink, 'center');
  });
}

/* ---------------- flöde ---------------- */
function allaRundor() {
  const par = shuffle(PAR).slice(0, 6);
  return par.map(p => {
    const target = Math.random() < 0.5 ? p[0] : p[1];
    const rhyme = target === p[0] ? p[1] : p[0];
    const andra = [];
    PAR.forEach(q => { if (q !== p) { andra.push(q[0], q[1]); } });
    const dis = shuffle(andra).slice(0, 2);
    return { target: target, rhyme: rhyme, val: shuffle([rhyme].concat(dis)) };
  });
}

function start() {
  G.rundor = allaRundor();
  G.runda = 0; G.stjarnor = 0; G.shelf = []; G.conf = [];
  G.screen = 'spel';
  G.val = null; G.fel = 0; G.felOrd = null; G.hintOrd = null; G.pop = -9;
  G.startT = G.t;
  forstaForsok = 0;
  report('round_start');
  fraga();
  speak('Hitta två ord som låter lika.', true);
}

function fraga() {
  const r = rundaNu();
  G.val = null; G.fel = 0; G.felOrd = null; G.hintOrd = null;
  setTimeout(() => { if (G.screen === 'spel') speak('Vad rimmar på ' + r.target + '?', true); }, 420);
}

function valj(ord) {
  if (G.screen !== 'spel' || G.val) return;
  const r = rundaNu();
  if (ord === r.rhyme) {
    G.val = ord; G.rattT = G.t; G.until = G.t + 1.7;
    if (G.fel === 0) forstaForsok++;
    G.stjarnor = Math.min(6, G.stjarnor + 1);
    G.shelf.push([r.target, r.rhyme]);
    G.pop = 0;
    SND.ratt();
    speak(r.target + ' och ' + r.rhyme + '!', true);
    for (let i = 0; i < 16; i++) {
      G.conf.push({
        x: W * 0.5 + (Math.random() - 0.5) * W * 0.6, y: G.t ? L.cy - 40 : 0,
        vy: -60 - Math.random() * 120, vx: (Math.random() - 0.5) * 90,
        a: Math.random() * 6, va: (Math.random() - 0.5) * 8, s: 8 + Math.random() * 10,
        col: [COL.star, COL.mint, COL.coral, '#a97fb5'][Math.floor(Math.random() * 4)], liv: 1.6
      });
    }
  } else {
    G.fel++; G.felOrd = ord; G.felT = G.t;
    SND.fel();
    report('hint');
    if (G.fel >= 2) {
      G.hintOrd = r.rhyme; G.hintT = G.t;
      SND.hint();
      speak('Nästan. ' + r.target + ' rimmar på ' + r.rhyme + '.', true);
    } else {
      speak('Nästan. Prova igen.', true);
    }
  }
}

function nasta() {
  if (G.runda < G.rundor.length - 1) {
    G.runda++;
    fraga();
  } else {
    G.screen = 'fest';
    G.val = null;
    G.dans = G.t;
    report('round_done', Math.round(100 * forstaForsok / G.rundor.length));
    SND.win();
    speak('Bra jobbat! Alla rim är i stugan.', true);
    for (let i = 0; i < 40; i++) {
      G.conf.push({
        x: Math.random() * W, y: -20 - Math.random() * H * 0.4,
        vy: 50 + Math.random() * 90, vx: (Math.random() - 0.5) * 40,
        a: Math.random() * 6, va: (Math.random() - 0.5) * 6, s: 8 + Math.random() * 10,
        col: [COL.star, COL.mint, COL.coral, '#a97fb5'][Math.floor(Math.random() * 4)], liv: 6
      });
    }
  }
}

function update(dt) {
  G.t = (performance.now() - T0) / 1000;
  if (G.pop > -8) G.pop += dt;
  if (G.screen === 'spel' && G.val && G.t > G.until) nasta();
  for (const c of G.conf) {
    c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 260 * dt; c.a += c.va * dt; c.liv -= dt;
  }
  G.conf = G.conf.filter(c => c.liv > 0 && c.y < H + 40);
}

/* ---------------- pek ------------------------------------------ */
function hitAt(x, y) {
  for (let i = G.hits.length - 1; i >= 0; i--) {
    const h = G.hits[i];
    if (h.r != null) {
      if ((x - h.x) ** 2 + (y - h.y) ** 2 <= h.r * h.r) return h;
    } else if (Math.abs(x - h.x) <= h.w / 2 && Math.abs(y - h.y) <= h.h / 2) return h;
  }
  return null;
}

function onDown(x, y) {
  audio();
  G.press = { x: x, y: y };
  const h = hitAt(x, y);
  if (!h) return;
  SND.tryck();
  if (h.id === 'start') { start(); return; }
  if (h.id === 'igen') { start(); return; }
  if (h.id === 'spk') { speak('Vad rimmar på ' + targetNu() + '?', true); return; }
  if (String(h.id).indexOf('free:') === 0) {
    const par = G.shelf[+String(h.id).split(':')[1]];
    if (par) {
      G.free = par; G.freeT = G.t;
      speak(par[0], true);
      setTimeout(() => { if (G.screen === 'fest') speak(par[1]); }, 780);
    }
    return;
  }
  valj(String(h.id));
}

cv.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  const r = cv.getBoundingClientRect();
  onDown(e.clientX - r.left, e.clientY - r.top);
});
cv.addEventListener('contextmenu', (e) => e.preventDefault());

/* ---------------- loop ---------------- */
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  try {
    update(dt);
    if (W !== window.innerWidth || H !== window.innerHeight) resize();
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    G.hits = [];
    if (GRID) drawGrid();
    else if (G.screen === 'intro') drawIntro();
    else if (G.screen === 'spel') drawSpel();
    else drawFest();
  } catch (e) {
    window.__errs.push(e.message);
  }
  requestAnimationFrame(frame);
}

/* ---------------- start ---------------- */
resize();
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 120));
T0 = performance.now();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
requestAnimationFrame(frame);

/* ---------------- testkrok ---------------- */
window.__rs = {
  state() {
    const r = G.screen === 'spel' ? rundaNu() : null;
    return {
      screen: G.screen, runda: G.runda, stjarnor: G.stjarnor, shelf: G.shelf.length,
      target: r ? r.target : null, rhyme: r ? r.rhyme : null, val: r ? r.val : null,
      ratt: r ? r.rhyme : null, fel: G.fel, hits: G.hits.length, conf: G.conf.length,
      errs: window.__errs.slice()
    };
  },
  start() { start(); return this.state(); },
  tap(ord) { const r = rundaNu(); if (!r.val.includes(ord)) return 'finns inte i rundan'; valj(ord); return this.state(); },
  ratt() { return this.tap(rundaNu().rhyme); },
  fel() { const r = rundaNu(); const f = r.val.filter(o => o !== r.rhyme)[0]; return this.tap(f); },
  hitsList() { return G.hits.map(h => h.id); },
  skip() { G.until = G.t - 1; }
};