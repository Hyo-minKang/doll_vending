// 효과음과 배경음악을 모두 코드로 합성한다
import { state } from './store.js'
let ac, musicBus, timer, step = 0, next = 0
function ctx() {
  if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); musicBus = ac.createGain(); musicBus.gain.value = 0.3; musicBus.connect(ac.destination) }
  if (ac.state === 'suspended') ac.resume()
  return ac
}
function tone(f, t, len, type = 'triangle', vol = 0.2, out = ac.destination, slide = 0) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t)
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len)
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + len)
  o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02)
}
const hz = n => 440 * 2 ** ((n - 69) / 12)
let hiss
function noise(t, len, vol, freq, out = ac.destination) {
  if (!hiss) { hiss = ac.createBuffer(1, ac.sampleRate / 2, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1 }
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hiss; f.type = 'bandpass'; f.frequency.value = freq
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + len)
}
const shutter = t => { noise(t, 0.05, 0.7, 2600); noise(t + 0.09, 0.07, 0.5, 1500) }
const FX = {
  click: t => noise(t, 0.035, 0.35, 3200),
  drop: t => { shutter(t); tone(330, t + 0.15, 0.5, 'sine', 0.08, ac.destination, 160) },
  grab: t => { tone(196, t, 0.1, 'sine', 0.25); tone(294, t + 0.09, 0.12, 'sine', 0.2) },
  slip: t => tone(520, t, 0.4, 'sine', 0.18, ac.destination, 130),
  miss: t => { tone(294, t, 0.18, 'sine', 0.2); tone(262, t + 0.18, 0.35, 'sine', 0.2) },
  tick: t => tone(1320, t, 0.04, 'sine', 0.12),
  get: t => { shutter(t); for (let i = 0; i < 9; i++) noise(t + 0.25 + i * 0.045, 0.03, 0.12, 900); [65, 69, 72, 77, 81].forEach((n, i) => mallet(hz(n), t + 0.75 + i * 0.11, 0.7, 0.2)) },
}
// 나무 실로폰 소리
function mallet(f, t, len, vol, out = ac.destination) { tone(f, t, len, 'sine', vol, out); tone(f * 4, t, len * 0.25, 'sine', vol * 0.22, out) }
export function sfx(name) { if (state.sound) try { FX[name](ctx().currentTime + 0.01) } catch {} }
// 배경음악: 동네 사진관 라디오에서 나올 법한 느긋한 왈츠 (직접 만든 32마디, 한 칸 = 8분음표)
const BARS = [[41, 65, 69, 72], [38, 65, 69, 72], [43, 65, 70, 74], [36, 64, 70, 72], [45, 64, 67, 72], [38, 66, 69, 72], [43, 65, 70, 74], [36, 64, 67, 70], [46, 65, 69, 74], [46, 65, 68, 73], [45, 64, 69, 72], [38, 66, 69, 72], [43, 65, 70, 74], [36, 64, 70, 72], [41, 65, 69, 72], [36, 64, 67, 70]]
const LEAD = [[77, 0, 0, 76, 77, 0], [81, 0, 0, 0, 77, 0], [79, 0, 77, 0, 74, 0], [76, 0, 0, 0, 0, 0], [79, 0, 0, 76, 79, 0], [84, 0, 0, 0, 81, 0], [82, 0, 81, 0, 79, 0], [76, 0, 72, 0, 0, 0], [74, 0, 77, 0, 81, 0], [80, 0, 0, 77, 73, 0], [76, 0, 72, 0, 76, 0], [78, 0, 0, 0, 0, 0], [79, 0, 82, 0, 81, 0], [79, 0, 0, 76, 74, 0], [77, 0, 0, 0, 72, 0], [0, 0, 0, 0, 0, 0]]
function pump() {
  while (next < ac.currentTime + 0.25) {
    const bar = (step / 6 | 0) % 32, k = step % 6, [bass, ...ch] = BARS[bar % 16], n = LEAD[bar % 16][k]
    if (k === 0) tone(hz(bass), next, 0.75, 'triangle', 0.42, musicBus)
    if (k === 2 || k === 4) { for (const c of ch) tone(hz(c - 12), next, 0.24, 'triangle', 0.075, musicBus); noise(next, 0.05, 0.05, 6500, musicBus) }
    if (n && bar < 16) mallet(hz(n), next, 0.6, 0.24, musicBus)
    else if (bar >= 16 && k !== 1) mallet(hz(ch[[0, 0, 1, 2, 1, 2][k]] + 12), next, 0.45, 0.13, musicBus)
    next += k % 2 ? 0.2 : 0.25; step++
  }
}
export function music(on) {
  clearInterval(timer); if (!on) return
  try { next = ctx().currentTime + 0.05; timer = setInterval(pump, 80) } catch {}
}
