import { state, save, loadRun, saveRun } from './store.js'
import { KINDS, SPECIALS, BODY_SHAPES, BODY_COLORS, FACE_ASPECT, faceTexture, Studio } from './plush.js'
import { World, MACHINE, AIM_TIME } from './world.js'
import { sfx, music } from './audio.js'

const $ = id => document.getElementById(id)
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e }
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src })
const MAX_QTY = 5, PRIZE = 10, faces = new Map()
let world, started = false, dirty = false
const studio = new Studio()

const addFace = async c => faces.set(c.id, faceTexture(await loadImg(c.face)))
const specOf = id => [...KINDS, ...SPECIALS, ...state.customs].find(k => k.id === id)
const thumb = s => studio.thumb(s, faces.get(s.id))

// 기계에 넣을 20개: 내 인형을 먼저, 나머지는 기본 인형을 골고루
function lineup() {
  const out = []
  for (const c of state.customs) for (let i = 0; i < c.qty; i++) out.push(c)
  const pool = [...KINDS].sort(() => Math.random() - 0.5)
  for (let i = 0; out.length < MACHINE; i++) out.push(pool[i % pool.length])
  // 나중에 떨어뜨린 것이 위에 쌓이므로 사진 인형을 뒤로 보낸다
  return out.slice(0, MACHINE).sort((a, b) => !!a.face - !!b.face).map(spec => ({ spec, tex: faces.get(spec.id) }))
}
const refill = () => { world.fill(lineup()); hud(); keepRun() }
// 내 인형을 바꾸고 아직 다시 채우기 전이면 옛 판을 남기지 않는다
const keepRun = () => { if (started) saveRun(dirty || !world.dolls.length ? null : world.snapshot()) }

function hud() {
  const all = [...KINDS, ...SPECIALS, ...state.customs]
  $('nTotal').textContent = state.total; $('nLeft').textContent = world.dolls.length
  $('nAlbum').textContent = `${all.filter(k => state.album[k.id]).length}/${all.length}`
  $('bMusic').classList.toggle('off', !state.music); $('bSound').classList.toggle('off', !state.sound)
  world.guide = state.guide; $('bGuide').classList.toggle('off', !state.guide); $('bGuide').setAttribute('aria-pressed', state.guide)
}
let toastT; const toast = m => { $('toast').textContent = m; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 1800) }

// ── 획득 ──
const wins = []
function onGet(item) {
  const id = item.spec.id, first = !state.album[id]
  state.total++; state.album[id] = (state.album[id] || 0) + 1; save(); hud(); keepRun()
  wins.push([item.spec, first]); if (wins.length === 1) showWin()
}
function showWin() {
  const [s, first] = wins[0]; sfx('get'); $('win').hidden = false
  studio.show($('winBox'), s, faces.get(s.id)); $('winName').textContent = s.name
  $('winTag').textContent = first ? '처음 찍은 사진이에요' : `${state.album[s.id]}번째 사진`; $('bWin').focus()
}
$('bWin').onclick = () => {
  sfx('click'); wins.shift(); studio.hide(); $('win').hidden = true
  if (wins.length) return showWin()
  if (!world.dolls.length) { refill(); toast('인형을 새로 채웠어요!') }
}

// ── 창 ──
const modals = ['help', 'album', 'mine', 'editor'], busy = () => !$('win').hidden || modals.some(m => !$(m).hidden)
const open = id => { sfx('click'); input.keys.clear(); modals.forEach(m => $(m).hidden = m !== id) }
function closeAll() {
  sfx('click'); studio.hide(); modals.forEach(m => $(m).hidden = true)
  if (dirty) { dirty = false; refill(); toast('내 인형으로 다시 채웠어요!') }
}
document.querySelectorAll('[data-close]').forEach(b => b.onclick = closeAll)

function drawAlbum() {
  const all = [...KINDS, ...SPECIALS, ...state.customs], have = state.total - state.spent
  $('albumN').textContent = `${all.filter(k => state.album[k.id]).length} / ${all.length}`
  $('tradeBar').style.width = Math.min(1, have / PRIZE) * 100 + '%'; $('tradeN').textContent = have < PRIZE ? `${PRIZE - have}마리 더 뽑으면 받아요` : `지금 ${have / PRIZE | 0}마리 받을 수 있어요`; $('bTrade').disabled = have < PRIZE
  $('bReset').disabled = !state.total
  $('albumGrid').replaceChildren(...[...state.customs, ...KINDS, ...SPECIALS].map(k => {
    const n = state.album[k.id] || 0, mine = !!k.face, c = el('div', 'card' + (n ? '' : ' no')), i = el('img'); i.src = thumb(k); i.alt = ''
    c.append(i, el('span', '', n || mine ? k.name : '아직 못 찍음')); if (n > 1) c.append(el('em', '', n + '장')); return c
  }))
}
$('bAlbum').onclick = () => { drawAlbum(); open('album') }
$('bTrade').onclick = () => {
  if (state.total - state.spent < PRIZE) return
  const fresh = SPECIALS.filter(k => !state.album[k.id]), from = fresh.length ? fresh : SPECIALS, s = from[Math.random() * from.length | 0]
  state.spent += PRIZE; state.album[s.id] = (state.album[s.id] || 0) + 1; save(); hud(); closeAll()
  wins.push([s, state.album[s.id] === 1]); if (wins.length === 1) showWin()
}
// 되돌릴 수 없는 버튼은 한 번 더 눌러야 실행된다
function twice(b, sure, run) {
  const label = b.textContent; let t
  const off = () => { b.classList.remove('sure'); b.textContent = label }
  b.onclick = () => { clearTimeout(t); if (b.classList.contains('sure')) { off(); return run() } b.classList.add('sure'); b.textContent = sure; t = setTimeout(off, 3000) }
}
twice($('bReset'), '한 번 더 누르면 지워요', () => { state.total = state.spent = 0; state.album = {}; save(); hud(); drawAlbum(); toast('기록을 처음으로 되돌렸어요') })

// ── 내 인형 관리 ──
const used = () => state.customs.reduce((a, c) => a + c.qty, 0)
function drawMine() {
  $('mineNote').textContent = state.customs.length ? `기계 ${MACHINE}칸 중 ${used()}칸이 내 인형이에요. 바꾸면 창을 닫을 때 기계를 다시 채워요.` : '아직 만든 인형이 없어요. 사진 한 장이면 돼요. 사진은 이 기기에만 저장돼요.'
  $('mineList').replaceChildren(...state.customs.map(c => {
    const row = el('div', 'item'), img = el('img'), name = el('input'), q = el('div', 'qty'), del = el('button', 'del', '삭제')
    img.src = thumb(c); img.alt = ''; name.type = 'text'; name.maxLength = 12; name.value = c.name; name.setAttribute('aria-label', '인형 이름')
    name.onchange = () => { c.name = name.value.trim() || c.name; name.value = c.name; save() }
    const step = (d, label) => { const b = el('button', '', d > 0 ? '+' : '−'); b.setAttribute('aria-label', label); b.disabled = d > 0 ? c.qty >= MAX_QTY || used() >= MACHINE : c.qty <= 0; b.onclick = () => { c.qty += d; dirty = true; save(); drawMine() }; return b }
    q.append(step(-1, '줄이기'), el('b', '', c.qty + '개'), step(1, '늘리기'))
    twice(del, '정말 삭제', () => { state.customs = state.customs.filter(x => x !== c); delete state.album[c.id]; studio.thumbs.delete(c.id); dirty = true; save(); drawMine(); hud() })
    row.append(img, name, q, del); return row
  }))
}
$('bMine').onclick = () => { if (state.customs.length) { drawMine(); open('mine') } else openEditor() }
$('bNew').onclick = () => openEditor()

// ── 사진 편집 ──
const ed = { img: null, x: 0, y: 0, zoom: 1, rot: 0, shape: 'bear', color: BODY_COLORS[0] }
const cv = $('crop'), cg = cv.getContext('2d'), N = 480
function paint(g, n) {
  g.save(); g.fillStyle = '#e9cdb8'; g.fillRect(0, 0, n, n); g.scale(n / N, n / N)
  g.translate(N / 2 + ed.x, N / 2 + ed.y); g.rotate(ed.rot * Math.PI / 180)
  const s = N / Math.min(ed.img.width, ed.img.height) * ed.zoom; g.scale(s, s); g.drawImage(ed.img, -ed.img.width / 2, -ed.img.height / 2); g.restore()
}
function bake() { const c = el('canvas'); c.width = c.height = 384; paint(c.getContext('2d'), 384); return c }
let previewT
function redraw() {
  if (!ed.img) return
  paint(cg, N); cg.save(); cg.fillStyle = '#14213db0'; cg.beginPath(); cg.rect(0, 0, N, N); cg.moveTo(N / 2 + N / 2 * FACE_ASPECT, N / 2); cg.ellipse(N / 2, N / 2, N / 2 * FACE_ASPECT, N / 2, 0, 0, Math.PI * 2); cg.fill('evenodd')
  cg.strokeStyle = '#ffffff'; cg.lineWidth = 4; cg.setLineDash([12, 9]); cg.beginPath(); cg.ellipse(N / 2, N / 2, N / 2 * FACE_ASPECT - 3, N / 2 - 3, 0, 0, 7); cg.stroke(); cg.restore()
  clearTimeout(previewT); previewT = setTimeout(preview, 90)
}
const edSpec = () => ({ shape: ed.shape, color: ed.color, belly: '#fff3e2', ear: ed.shape === 'dinosuit' ? '#f2a33c' : '#ffb9c6' })
let edTex
function preview() {
  if ($('editor').hidden) return
  const t = studio.t; edTex?.dispose(); edTex = ed.img ? faceTexture(bake()) : null
  studio.show($('preview'), edSpec(), edTex); studio.t = t || 0
}
function chips() {
  $('shapes').replaceChildren(...BODY_SHAPES.map(([k, n]) => { const b = el('button', ed.shape === k ? 'on' : '', n); b.onclick = () => { ed.shape = k; chips(); preview() }; return b }))
  $('colors').replaceChildren(...BODY_COLORS.map((c, i) => { const b = el('button', ed.color === c ? 'on' : ''); b.style.background = c; b.setAttribute('aria-label', `색 ${i + 1}`); b.onclick = () => { ed.color = c; chips(); preview() }; return b }))
}
function openEditor() {
  Object.assign(ed, { img: null, x: 0, y: 0, zoom: 1, rot: 0, shape: 'bear', color: BODY_COLORS[0] })
  $('pick').hidden = false; $('bSave').disabled = true; $('nameI').value = ''; $('edErr').textContent = ''; $('file').value = ''; $('zoomR').value = 1; $('rotR').value = 0
  chips(); open('editor'); preview()
}
async function setPhoto(file) {
  if (!file) return
  const url = URL.createObjectURL(file)
  try {
    const img = await loadImg(url), k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = el('canvas')
    c.width = Math.max(1, img.width * k | 0); c.height = Math.max(1, img.height * k | 0); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
    Object.assign(ed, { img: c, x: 0, y: 0, zoom: 1, rot: 0 }); $('zoomR').value = 1; $('rotR').value = 0
    $('pick').hidden = true; $('bSave').disabled = false; $('edErr').textContent = ''; redraw()
  } catch { $('edErr').textContent = '이 사진은 열 수 없어요. JPG나 PNG로 바꿔서 다시 골라 주세요.' }
  URL.revokeObjectURL(url)
}
$('file').onchange = e => setPhoto(e.target.files[0])
$('editor').ondragover = e => e.preventDefault()
$('editor').ondrop = e => { e.preventDefault(); setPhoto(e.dataTransfer.files[0]) }
const setZoom = z => { z = Math.min(6, Math.max(1, z)); ed.x *= z / ed.zoom; ed.y *= z / ed.zoom; ed.zoom = z; $('zoomR').value = z; redraw() }
$('zoomR').oninput = e => setZoom(+e.target.value)
$('rotR').oninput = e => { ed.rot = +e.target.value; redraw() }
cv.addEventListener('wheel', e => { e.preventDefault(); if (ed.img) setZoom(ed.zoom * Math.exp(-e.deltaY * 0.002)) }, { passive: false })
const pts = new Map()
cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]) }
cv.onpointermove = e => {
  const p = pts.get(e.pointerId); if (!p || !ed.img) return
  const gap = () => { const [a, b] = [...pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) }
  const old = pts.size > 1 ? gap() : 0, k = N / cv.clientWidth / pts.size
  ed.x += (e.clientX - p[0]) * k; ed.y += (e.clientY - p[1]) * k; pts.set(e.pointerId, [e.clientX, e.clientY])
  if (old) setZoom(ed.zoom * gap() / old); else redraw()
}
cv.onpointerup = cv.onpointercancel = e => pts.delete(e.pointerId)
cv.onkeydown = e => { const d = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key]; if (d) { e.preventDefault(); ed.x += d[0]; ed.y += d[1]; redraw() } }
$('bCancel').onclick = () => { if (state.customs.length) { studio.hide(); drawMine(); open('mine') } else closeAll() }
$('bSave').onclick = async () => {
  const room = MACHINE - used(), c = { id: 'c' + Date.now().toString(36), name: $('nameI').value.trim() || `내 인형 ${state.customs.length + 1}`, face: bake().toDataURL('image/jpeg', 0.86), qty: Math.min(3, room), ...edSpec() }
  state.customs.push(c)
  if (!save()) { state.customs.pop(); save(); $('edErr').textContent = '저장 공간이 부족해요. 안 쓰는 내 인형을 지우고 다시 해 주세요.'; return }
  await addFace(c); studio.hide(); dirty = true; hud(); drawMine(); open('mine')
}

// ── 조작 ──
// iPad·iPhone 은 user-scalable=no 를 무시하므로 페이지 확대 제스처를 직접 막는다.
// 이미 확대된 상태라면 손가락으로 되돌릴 수 있게 그대로 둔다.
const zoomed = () => (window.visualViewport?.scale || 1) > 1.01
for (const t of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(t, e => { if (!zoomed()) e.preventDefault() }, { passive: false })
document.addEventListener('touchmove', e => { if (e.touches.length > 1 && !zoomed()) e.preventDefault() }, { passive: false })
const input = { keys: new Set(), sx: 0, sy: 0 }
const KEYS = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1] }
addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('editor').hidden) return $('bCancel').click()
  if (e.key === 'Escape' && busy() && $('win').hidden) return closeAll()
  if (!started || busy()) return
  if (KEYS[e.code]) { e.preventDefault(); input.keys.add(e.code) }
  if (e.code === 'KeyF' && !e.repeat && !e.metaKey && !e.ctrlKey && goFull) toggleFull()
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) world.drop() }
})
addEventListener('keyup', e => input.keys.delete(e.code)); addEventListener('blur', () => input.keys.clear())
const stick = $('stick'), knob = $('knob')
const moveStick = e => { const b = stick.getBoundingClientRect(), r = b.width / 2, x = (e.clientX - b.left - r) / r / 0.7, y = (e.clientY - b.top - r) / r / 0.7, l = Math.max(1, Math.hypot(x, y)); input.sx = x / l; input.sy = -y / l; knob.style.transform = `translate(${x / l * r * 0.55}px,${y / l * r * 0.55}px)` }
stick.onpointerdown = e => { stick.setPointerCapture(e.pointerId); moveStick(e) }
stick.onpointermove = e => { if (stick.hasPointerCapture(e.pointerId)) moveStick(e) }
stick.onlostpointercapture = () => { input.sx = input.sy = 0; knob.style.transform = '' }
$('bDrop').onclick = () => { world.drop(); $('bDrop').blur() }
const VIEWS = [-0.38, 0.85, -1.35]
$('bTurn').onclick = () => { sfx('click'); world.yawTo = VIEWS[(VIEWS.findIndex(v => Math.abs(v - world.yawTo) < 0.01) + 1) % 3]; world.pitchTo = 0.4; $('bTurn').blur() }
$('bZoom').onclick = () => { const on = world.zoomTo < 1.5; sfx('click'); world.zoomTo = on ? 2 : 1; $('bZoom').setAttribute('aria-pressed', on); $('bZoom').blur() }
// iOS 는 movementX/Y 가 0 일 수 있어 좌표 차이로 계산하고, 한 손가락일 때만 돌린다
const drag = new Map(), stage = $('stage')
stage.onpointerdown = e => { stage.setPointerCapture(e.pointerId); drag.set(e.pointerId, [e.clientX, e.clientY]) }
stage.onpointermove = e => {
  const p = drag.get(e.pointerId); if (!p) return
  drag.set(e.pointerId, [e.clientX, e.clientY]); if (drag.size > 1 || !started) return
  world.yawTo = Math.max(-1.5, Math.min(1.5, world.yawTo - (e.clientX - p[0]) * 0.007))
  world.pitchTo = Math.max(0.12, Math.min(1.15, world.pitchTo + (e.clientY - p[1]) * 0.005))
}
stage.onlostpointercapture = e => drag.delete(e.pointerId)
// 전체화면 (버튼 또는 F 키). iPad 는 webkit 접두어가 필요할 수 있다
const root = document.documentElement, fullEl = () => document.fullscreenElement || document.webkitFullscreenElement
const goFull = root.requestFullscreen || root.webkitRequestFullscreen
$('bFull').hidden = !goFull
function toggleFull() {
  if (fullEl()) return (document.exitFullscreen || document.webkitExitFullscreen).call(document)
  Promise.resolve(goFull.call(root)).catch(() => {})
  // 거절하거나 아무 응답도 없는 브라우저가 있어 결과를 직접 확인한다
  setTimeout(() => { if (!fullEl()) toast('이 화면에서는 전체화면을 쓸 수 없어요') }, 1200)
}
$('bFull').onclick = () => { sfx('click'); toggleFull(); $('bFull').blur() }
for (const t of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(t, () => { $('bFull').setAttribute('aria-pressed', !!fullEl()); world?.resize() })
$('bHelp').onclick = () => open('help')
$('bGuide').onclick = () => { state.guide = !state.guide; save(); hud(); sfx('click'); toast(state.guide ? '가이드선을 켰어요' : '가이드선을 껐어요'); $('bGuide').blur() }
$('bMusic').onclick = () => { state.music = !state.music; save(); music(state.music); hud() }
$('bSound').onclick = () => { state.sound = !state.sound; save(); hud(); sfx('click') }
$('bNewGame').onclick = () => { refill(); $('bStart').click() }
$('bStart').onclick = () => { started = true; keepRun(); $('title').hidden = true; $('hud').hidden = false; music(state.music); sfx('click'); if (!state.seenHelp) { state.seenHelp = true; save(); open('help') } }
setInterval(keepRun, 2000); addEventListener('pagehide', keepRun)
document.addEventListener('visibilitychange', () => { if (document.hidden) keepRun() })
document.addEventListener('visibilitychange', () => music(started && state.music && !document.hidden))

// ── 시작 ──
await document.fonts.load('700 40px "Noto Sans KR"', '인형').catch(() => {})
for (const c of [...state.customs]) await addFace(c).catch(() => {})
world = await World.create($('stage'), {
  sfx, get: onGet, miss: () => { sfx('miss'); toast('흔들렸어요. 한 장 더!') },
  phase: p => { $('bDrop').disabled = p !== 'aim' },
})
const run = loadRun()
if (run?.dolls?.length) try { world.restore(run, id => { const spec = specOf(id); return spec && { spec, tex: faces.get(id) } }) } catch (e) { console.warn('이어하기 복원 실패', e); world.clear() }
if (world.dolls.length) { hud(); $('bStart').textContent = '이어하기'; $('runNote').textContent = `남은 인형 ${world.dolls.length}개 · 뽑은 인형 ${state.total}개`; $('bNewGame').hidden = false }
else refill()
addEventListener('resize', () => world.resize())
if (new URLSearchParams(location.search).has('debug')) window.crane = { world, state, busy }
let last = performance.now()
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now
  world.input.x = input.sx; world.input.y = input.sy
  for (const k of input.keys) { world.input.x += KEYS[k][0]; world.input.y += KEYS[k][1] }
  world.frame(dt, started && !busy()); studio.tick(dt)
  const t = Math.ceil(world.time), n = $('nTime'); if (n.textContent !== String(t)) { n.textContent = t; $('bDrop').classList.toggle('hurry', t <= 5) }
  $('bDrop').style.setProperty('--p', (world.time / AIM_TIME).toFixed(3))
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
