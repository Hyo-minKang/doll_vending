import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

// c 몸, b 배·얼굴, a 포인트, d 어두운 부분
export const KINDS = [
  { id: 'octopus', name: '문어 둥둥이', shape: 'octopus', c: '#f0705a', b: '#ffd2c2', a: '#ffd2c2' },
  { id: 'penguin', name: '목도리 펭귄', shape: 'penguin', c: '#2f4468', b: '#fbfaf5', a: '#ff9a2e', d: '#e8503a' },
  { id: 'whale', name: '물뿜 고래', shape: 'whale', c: '#4c86c6', b: '#e4f0f7', a: '#a9dcf5' },
  { id: 'dino', name: '아기 공룡', shape: 'dino', c: '#62b58a', b: '#f6edc0', a: '#f2a33c' },
  { id: 'turtle', name: '느긋 거북', shape: 'turtle', c: '#a9cf6b', b: '#e9f0c0', a: '#3f8a6b', d: '#69b08a' },
  { id: 'owl', name: '밤샘 부엉이', shape: 'owl', c: '#8a6a55', b: '#efdcc0', a: '#f5a623', d: '#5d4437' },
  { id: 'elephant', name: '귀큰 코끼리', shape: 'elephant', c: '#93a7bd', b: '#f4c4c4', a: '#fbf6ea' },
  { id: 'giraffe', name: '목긴 기린', shape: 'giraffe', c: '#f6c653', b: '#fdeec2', a: '#b8703a', d: '#7a4a2a' },
  { id: 'sheep', name: '뭉게 양', shape: 'sheep', c: '#fbf6ea', b: '#574a55', a: '#574a55' },
  { id: 'hedgehog', name: '뾰족 고슴도치', shape: 'hedgehog', c: '#8b6048', b: '#f7dfbd', a: '#6b4635' },
  { id: 'bee', name: '붕붕 꿀벌', shape: 'bee', c: '#ffc52e', b: '#fff0b8', a: '#eaf6ff', d: '#43342f' },
  { id: 'snail', name: '빙글 달팽이', shape: 'snail', c: '#f3d59b', b: '#f3d59b', a: '#d8618c', d: '#f7a9c0' },
  { id: 'koala', name: '잎새 코알라', shape: 'koala', c: '#a3a8b4', b: '#f3f1ee', a: '#5fae62', d: '#3d3f4c' },
  { id: 'sloth', name: '안아줘 나무늘보', shape: 'sloth', c: '#b39072', b: '#f3e2c8', a: '#77573f', d: '#77573f' },
  { id: 'flamingo', name: '멋쟁이 홍학', shape: 'flamingo', c: '#ff8fa8', b: '#ffd0da', a: '#f45d80', d: '#38323c' },
  { id: 'cactus', name: '꽃핀 선인장', shape: 'cactus', c: '#57a868', b: '#e8f3cf', a: '#ff7fa5', d: '#d0774c' },
  { id: 'mushroom', name: '꼬마 버섯', shape: 'mushroom', c: '#8566c4', b: '#fdf1dc', a: '#ffe48a' },
  { id: 'avocado', name: '반쪽 아보카도', shape: 'avocado', c: '#4c7a3d', b: '#e3e98f', a: '#97613a' },
  { id: 'toast', name: '버터 식빵', shape: 'toast', c: '#c98544', b: '#fbe3b4', a: '#ffd23f' },
  { id: 'donut', name: '딸기 도넛', shape: 'donut', c: '#e0a561', b: '#ff93b4', a: '#ffffff' },
  { id: 'ghost', name: '수줍은 유령', shape: 'ghost', c: '#f6f5fb', b: '#dcd6f5', a: '#e8503a' },
]
export const SPECIALS = [
  { id: 'sp-unicorn', name: '무지개 유니콘', shape: 'unicorn', c: '#fdf7fb', b: '#ffdbe6', a: '#ffcf4a' },
  { id: 'sp-dragon', name: '황금배 용', shape: 'dragon', c: '#d8433c', b: '#ffd36b', a: '#ffb52e' },
  { id: 'sp-astro', name: '우주비행사', shape: 'astronaut', c: '#f4f5f8', b: '#c5ccd9', a: '#e8503a', d: '#2f4468' },
]
export const BODY_SHAPES = [['bear', '곰'], ['bunny', '토끼'], ['cat', '고양이'], ['dog', '강아지'], ['dinosuit', '공룡 옷'], ['beesuit', '꿀벌 옷'], ['sheepsuit', '양털 옷'], ['none', '귀 없음']]
export const BODY_COLORS = ['#a9683c', '#e9c79d', '#fbf4ee', '#f59ab8', '#ffc52e', '#62b58a', '#6fb7ea', '#a58be8', '#4a4350']

// 사진 인형의 몸 치수
const HEAD = { y: 0.36, r: 0.52 }, BODY = { y: -0.34, r: 0.45 }
// 물리에서 쓰는 공 묶음. 모양마다 실제 윤곽에 맞춘다
const ring = (n, R, r) => Array.from({ length: n }, (_, i) => ({ x: Math.cos(i / n * 6.2832) * R, y: Math.sin(i / n * 6.2832) * R, r }))
const BALLS = {
  octopus: [{ y: 0.2, r: 0.53 }, { y: -0.36, r: 0.46 }], penguin: [{ y: 0.32, r: 0.42 }, { y: -0.3, r: 0.5 }],
  whale: [{ y: -0.05, z: 0.12, r: 0.54 }, { y: 0.02, z: -0.5, r: 0.34 }], dino: [{ y: 0.4, z: 0.1, r: 0.42 }, { y: -0.35, r: 0.47 }, { y: -0.5, z: -0.6, r: 0.2 }],
  turtle: [{ y: -0.1, z: -0.05, r: 0.55 }, { y: 0.08, z: 0.66, r: 0.27 }], owl: [{ y: 0.26, r: 0.46 }, { y: -0.3, r: 0.5 }],
  elephant: [{ y: 0.32, r: 0.46 }, { y: -0.36, r: 0.46 }, { y: -0.1, z: 0.6, r: 0.16 }], giraffe: [{ y: -0.42, r: 0.43 }, { y: 0.12, r: 0.24 }, { y: 0.68, z: 0.08, r: 0.28 }],
  sheep: [{ y: -0.05, z: -0.05, r: 0.58 }, { y: 0.2, z: 0.36, r: 0.32 }], hedgehog: [{ y: -0.08, r: 0.62 }], bee: [{ y: 0.36, r: 0.42 }, { y: -0.3, r: 0.46 }],
  snail: [{ y: 0.12, z: -0.22, r: 0.52 }, { y: -0.4, z: 0.4, r: 0.28 }, { y: 0.1, z: 0.62, r: 0.25 }], koala: [{ y: 0.32, r: 0.5 }, { y: -0.36, r: 0.44 }],
  sloth: [{ y: 0.34, r: 0.44 }, { y: -0.32, r: 0.47 }], flamingo: [{ y: -0.28, r: 0.42 }, { y: 0.2, z: 0.2, r: 0.2 }, { y: 0.6, z: 0.26, r: 0.24 }],
  cactus: [{ y: 0.22, r: 0.44 }, { y: -0.48, r: 0.38 }], mushroom: [{ y: 0.3, r: 0.56 }, { y: -0.38, r: 0.42 }], avocado: [{ y: 0.32, r: 0.36 }, { y: -0.28, r: 0.49 }],
  toast: [{ x: -0.26, y: 0.28, r: 0.28 }, { x: 0.26, y: 0.28, r: 0.28 }, { x: -0.26, y: -0.3, r: 0.28 }, { x: 0.26, y: -0.3, r: 0.28 }], donut: ring(6, 0.42, 0.27),
  ghost: [{ y: 0.24, r: 0.48 }, { y: -0.34, r: 0.48 }], unicorn: [{ y: 0.38, r: 0.42 }, { y: -0.34, r: 0.46 }], dragon: [{ y: 0.4, z: 0.1, r: 0.42 }, { y: -0.35, r: 0.47 }, { y: -0.5, z: -0.6, r: 0.2 }],
  astronaut: [{ y: 0.34, r: 0.53 }, { y: -0.36, r: 0.45 }],
}
export const ballsOf = spec => (BALLS[spec.shape] || [HEAD, BODY]).map(b => ({ x: 0, y: 0, z: 0, ...b }))

// ── 재질: 털, 뜨개, 펠트 ──
const bumpTex = (draw, u, v) => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256); draw(g)
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(u, v); return t
}
const fur = bumpTex(g => {
  for (let i = 0; i < 9000; i++) { const v = Math.random() * 255 | 0, a = Math.random() * 6.3, x = Math.random() * 256, y = Math.random() * 256; g.strokeStyle = `rgba(${v},${v},${v},.35)`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 5, y + Math.sin(a) * 5); g.stroke() }
}, 3, 2)
const knit = bumpTex(g => {
  g.fillStyle = '#303030'; g.fillRect(0, 0, 256, 256); g.lineCap = 'round'; g.lineWidth = 10
  for (let y = -16; y < 272; y += 16) for (let x = 0; x < 256; x += 32) for (const [d, v] of [[-1, '#d8d8d8'], [1, '#f2f2f2']]) { g.strokeStyle = v; g.beginPath(); g.moveTo(x + 16, y + 14); g.lineTo(x + 16 + d * 11, y); g.stroke() }
}, 3, 2.4)
const mats = new Map()
// 'k:#색' 뜨개, 'f:#색' 펠트, 's:#색' 매끈, 'm:#색' 금속, 그냥 '#색' 털
function mat(key) {
  if (!mats.has(key)) {
    const [k, col] = key[1] === ':' ? [key[0], key.slice(2)] : ['', key], c = new THREE.Color(col)
    mats.set(key, k === 's' ? new THREE.MeshStandardMaterial({ color: c, roughness: 0.18 }) : k === 'm' ? new THREE.MeshStandardMaterial({ color: c, roughness: 0.28, metalness: 0.65 })
      : k === 'f' ? new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, side: THREE.DoubleSide })
      : new THREE.MeshPhysicalMaterial({ color: c, roughness: 1, bumpMap: k ? knit : fur, bumpScale: k ? 3 : 1.6, sheen: 0.3, sheenRoughness: 0.5, sheenColor: c.clone().lerp(new THREE.Color('#fff'), 0.4) }))
  }
  return mats.get(key)
}
const THREAD = 'f:#3a2c34', EYE = 's:#1b1620', SHINE = 's:#ffffff', BLUSH = 'f:#ff9aa8'

// ── 모델링 도구: 조각을 모아 재질별로 한 덩어리로 합친다 ──
const UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3(0, 0, 1), V = (x, y, z) => new THREE.Vector3(x, y, z)
class Sew {
  parts = new Map(); solid = []; ray = new THREE.Raycaster()
  geo(m, g, x = 0, y = 0, z = 0, { r = [0, 0, 0], q, s = [1, 1, 1], solid = false } = {}) {
    if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()])
    g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), q || new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V(...s)))
    if (!this.parts.has(m)) this.parts.set(m, []); this.parts.get(m).push(g)
    if (solid) this.solid.push(new THREE.Mesh(g, SOLID)); return this
  }
  ball(m, x, y, z, sx, sy = sx, sz = sx, o) { const n = Math.max(sx, sy, sz) > 0.2; return this.geo(m, new THREE.SphereGeometry(1, n ? 22 : 10, n ? 15 : 7), x, y, z, { ...o, s: [sx, sy, sz] }) }
  both(f) { f(-1); f(1); return this }
  // 회전체. pts: [반지름, 높이]…, flute: [주름 수, 깊이, 이 높이 아래에만]
  lathe(m, pts, o = {}) {
    const g = new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))).getPoints(20).map(p => (p.x = Math.max(0, p.x), p)), 34), p = g.attributes.position
    if (o.flute) { const [n, k, below] = o.flute; for (let i = 0; i < p.count; i++) { const w = below == null ? 1 : Math.min(1, Math.max(0, (below - p.getY(i)) / 0.3)), f = 1 + k * w * Math.cos(n * Math.atan2(p.getX(i), p.getZ(i))); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f) } g.computeVertexNormals() }
    return this.geo(m, g, 0, o.y || 0, o.z || 0, o)
  }
  // 굵기가 변하는 관(꼬리, 다리, 목, 코)
  tube(m, pts, r0, r1 = r0, solid = false) {
    const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n = Math.max(12, pts.length * 5), rad = 9, g = new THREE.TubeGeometry(c, n, 1, rad), p = g.attributes.position
    for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), r = r0 + (r1 - r0) * i / n; for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; p.setXYZ(k, o.x + (p.getX(k) - o.x) * r, o.y + (p.getY(k) - o.y) * r, o.z + (p.getZ(k) - o.z) * r) } }
    this.geo(m, g, 0, 0, 0, { solid }); this.ball(m, ...pts[0], r0); return this.ball(m, ...pts.at(-1), r1)
  }
  cone(m, x, y, z, r, h, o = {}) { return this.geo(m, new THREE.ConeGeometry(r, h, 16), x, y, z, o) }
  spike(m, p, dir, r, h, flat = 1) { const d = V(...dir).normalize(); return this.geo(m, new THREE.ConeGeometry(r, h, 8), p[0] + d.x * h * 0.35, p[1] + d.y * h * 0.35, p[2] + d.z * h * 0.35, { q: new THREE.Quaternion().setFromUnitVectors(UP, d), s: [flat, 1, 1] }) }
  ring(m, x, y, z, R, r, o) { return this.geo(m, new THREE.TorusGeometry(R, r, 10, 32), x, y, z, o) }
  // 겉면 위의 점: 눈·입·무늬가 뜨거나 묻히지 않게 광선으로 찾는다
  hit(from, dir) { this.ray.set(V(...from), V(...dir).normalize()); const h = this.ray.intersectObjects(this.solid, false)[0]; return h ? { p: h.point, n: h.face.normal.clone() } : { p: V(...from).addScaledVector(V(...dir), 3), n: V(...dir).negate() } }
  stick(m, h, sx, sy, depth = 0.02, roll = 0, lift = 0) { const q = new THREE.Quaternion().setFromUnitVectors(FWD, h.n).multiply(new THREE.Quaternion().setFromAxisAngle(FWD, roll)); const p = h.p.clone().addScaledVector(h.n, lift); return this.ball(m, p.x, p.y, p.z, sx, sy, depth, { q }) }
  dot(m, x, y, sx, sy = sx, depth, roll, lift) { return this.stick(m, this.hit([x, y, 3], [0, 0, -1]), sx, sy, depth, roll, lift) }
  // 둘레 방향 각도 th(앞=0), 높이 y 에 무늬 붙이기
  spot(m, th, y, sx, sy = sx, depth, roll) { return this.stick(m, this.hit([Math.sin(th) * 3, y, Math.cos(th) * 3], [-Math.sin(th), 0, -Math.cos(th)]), sx, sy, depth, roll) }
  // 겉면을 따라가는 실 자수
  thread(pts, r = 0.013, m = THREAD) { return this.tube(m, pts.map(([x, y]) => { const { p, n } = this.hit([x, y, 3], [0, 0, -1]); return p.addScaledVector(n, r * 0.4).toArray() }), r) }
  face(x, y, { r = 0.055, eye = 'dot', mouth = 'smile', my = y - 0.13, w = 0.07, cheek = 0.1, cy = y - 0.1 } = {}) {
    this.both(d => {
      if (eye === 'dot') { this.dot(EYE, d * x, y, r, r * 1.15, 0.03); const h = this.hit([d * x + r * 0.3, y + r * 0.4, 3], [0, 0, -1]); this.stick(SHINE, h, r * 0.3, r * 0.3, 0.012, 0, 0.026) }
      if (eye === 'big') { this.dot(SHINE, d * x, y, r * 1.7, r * 1.8, 0.03); this.dot(EYE, d * x * 0.93, y, r, r * 1.15, 0.03, 0, 0.022); this.dot(SHINE, d * x * 0.93 + r * 0.35, y + r * 0.45, r * 0.3, r * 0.3, 0.012, 0, 0.05) }
      if (eye === 'sleep' || eye === 'joy') { const k = eye === 'joy' ? 1 : -1; this.thread([[d * x - r * 1.2, y - k * r * 0.4], [d * x, y + k * r * 0.5], [d * x + r * 1.2, y - k * r * 0.4]], 0.016) }
      if (cheek) this.dot(BLUSH, d * (x + cheek), cy, 0.065, 0.042, 0.012)
    })
    if (mouth === 'smile') this.thread([[-w, my + 0.02], [-w * 0.4, my - w * 0.4], [w * 0.4, my - w * 0.4], [w, my + 0.02]])
    if (mouth === 'w') this.thread([[-w, my], [-w * 0.55, my - w * 0.55], [0, my], [w * 0.55, my - w * 0.55], [w, my]])
    if (mouth === 'o') this.dot('f:#8c2f3a', 0, my, w * 0.5, w * 0.65, 0.02)
    return this
  }
  // 옆구리의 상표 천 조각
  tag(x, y, z) { return this.geo('f:#e8503a', new THREE.BoxGeometry(0.13, 0.1, 0.015), x, y, z, { r: [0, 0.2, -0.15] }) }
  done() { return [...this.parts].map(([m, gs]) => ({ m, g: gs.length > 1 ? mergeGeometries(gs.map(g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g })) : gs[0] })) }
}
const SOLID = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), S = { solid: true }
const fib = n => Array.from({ length: n }, (_, i) => { const y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r] })
const RAINBOW = ['#ff6b6b', '#ffa94d', '#ffe066', '#69db7c', '#5bb8ff', '#b197fc']

// 앉은 몸통에 붙는 짧은 팔다리
const limbs = (b, c, pad, { ax = 0.4, ay = -0.18, fx = 0.25, fy = -0.72 } = {}) => b.both(d => {
  b.tube(c, [[d * ax * 0.8, ay + 0.08, 0.05], [d * (ax + 0.12), ay - 0.12, 0.16], [d * (ax + 0.06), ay - 0.26, 0.28]], 0.12, 0.1)
  b.tube(c, [[d * fx * 0.9, fy + 0.08, 0.02], [d * fx, fy, 0.3]], 0.16, 0.15); if (pad) b.ball(pad, d * fx, fy, 0.43, 0.09, 0.09, 0.035)
})
const dinoBody = (b, s, wings) => {
  b.lathe(s.c, [[0, -0.78], [0.36, -0.72], [0.47, -0.42], [0.36, -0.02], [0.24, 0.2], [0, 0.3]], S).ball(s.b, 0, -0.38, 0.13, 0.35, 0.38, 0.37)
  for (const y of [-0.22, -0.36, -0.5]) b.thread([[-0.2, y], [0, y - 0.02], [0.2, y]], 0.01, 'f:#d9b65c')
  b.ball(s.c, 0, 0.46, 0.04, 0.4, 0.36, 0.4, S).ball(s.c, 0, 0.36, 0.34, 0.29, 0.2, 0.22, S)
  b.both(d => b.dot(THREAD, d * 0.08, 0.44, 0.02, 0.016, 0.012)).face(0.23, 0.55, { r: 0.058, my: 0.31, w: 0.13, cheek: 0.02, cy: 0.38 })
  b.tube(s.c, [[0, -0.5, -0.25], [0.04, -0.62, -0.62], [0.16, -0.58, -0.92], [0.3, -0.42, -1.05]], 0.26, 0.06)
  for (const [y, z, dy, dz, r] of [[0.8, -0.02, 1, -0.2, 0.12], [0.66, -0.26, 0.6, -1, 0.13], [0.38, -0.32, 0.1, -1, 0.12], [0.08, -0.26, 0.2, -1, 0.13], [-0.2, -0.38, 0.3, -1, 0.14], [-0.4, -0.52, 1, -0.6, 0.13], [-0.4, -0.76, 1, -0.2, 0.1]]) b.spike('f:' + s.a, [z < -0.7 ? 0.08 : 0, y, z], [0, dy, dz], r, 0.24, 0.35)
  limbs(b, s.c, null, { ax: 0.34, ay: -0.12 }); b.both(d => { for (const k of [-1, 0, 1]) b.ball('f:' + s.b, d * 0.25 + k * 0.08, -0.76, 0.44, 0.04) })
  if (wings) b.both(d => {
    const w = new THREE.Shape(); w.moveTo(0, 0); w.quadraticCurveTo(0.3, 0.5, 0.75, 0.5); w.quadraticCurveTo(0.6, 0.3, 0.68, 0.1); w.quadraticCurveTo(0.48, 0.16, 0.42, -0.08); w.quadraticCurveTo(0.24, 0.04, 0, -0.18)
    b.geo('f:' + s.a, new THREE.ExtrudeGeometry(w, { depth: 0.04, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }), d * 0.12, -0.08, -0.32, { r: [0, d > 0 ? 0.35 : Math.PI - 0.35, 0] })
    b.tube('m:' + s.a, [[d * 0.17, 0.74, -0.04], [d * 0.25, 0.92, -0.12], [d * 0.22, 1.04, -0.24]], 0.06, 0.02)
  })
}

const MODELS = {
  octopus(b, s) {
    b.lathe(s.c, [[0, -0.38], [0.36, -0.34], [0.46, -0.12], [0.56, 0.22], [0.42, 0.62], [0, 0.76]], S)
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * 6.2832, x = Math.sin(a), z = Math.cos(a), p = r => [x * r, 0, z * r], at = (r, y) => { const q = p(r); q[1] = y; return q }; b.tube(s.c, [at(0.24, -0.22), at(0.42, -0.52), at(0.56, -0.72), at(0.72, -0.66), at(0.76, -0.52)], 0.15, 0.06); b.ball('f:' + s.b, x * 0.7, -0.57, z * 0.7, 0.05) }
    b.face(0.2, 0.16, { r: 0.075, eye: 'big', mouth: 'o', my: -0.06, w: 0.1, cheek: 0.13, cy: 0.0 }); for (const [t, y] of [[2.6, 0.45], [3.3, 0.3], [2.0, 0.3], [0.9, 0.55]]) b.spot('f:' + s.b, t, y, 0.08, 0.07)
  },
  penguin(b, s) {
    b.lathe(s.c, [[0, -0.8], [0.38, -0.76], [0.52, -0.42], [0.47, 0.04], [0.42, 0.4], [0.27, 0.7], [0, 0.8]], S).ball(s.b, 0, -0.34, 0.19, 0.42, 0.44, 0.42, S)
    b.both(d => { b.ball(s.b, d * 0.15, 0.36, 0.23, 0.2, 0.23, 0.2, S); b.ball(s.c, d * 0.52, -0.16, 0.02, 0.085, 0.36, 0.2, { r: [0.1, 0, d * 0.32] }); b.ball('f:' + s.a, d * 0.21, -0.8, 0.26, 0.17, 0.06, 0.24) })
    b.face(0.17, 0.4, { mouth: '', cheek: 0.08, cy: 0.28 }).cone('f:' + s.a, 0, 0.29, 0.5, 0.075, 0.18, { r: [Math.PI / 2, 0, 0], s: [1.3, 1, 0.7] })
    b.ring('k:' + s.d, 0, 0.06, 0.02, 0.44, 0.085, { r: [Math.PI / 2, 0, 0], s: [1, 1, 1.1] }).geo('k:' + s.d, new RoundedBoxGeometry(0.18, 0.4, 0.08, 3, 0.03), 0.22, -0.16, 0.52, { r: [-0.1, 0.35, 0.12] }).cone(s.c, 0, 0.84, 0, 0.05, 0.16, { r: [0.4, 0, 0] })
  },
  whale(b, s) {
    b.ball(s.c, 0, 0, 0.08, 0.56, 0.5, 0.64, S).ball(s.b, 0, -0.14, 0.13, 0.52, 0.42, 0.62, S).tube(s.c, [[0, 0, -0.35], [0, 0.06, -0.72], [0, 0.32, -0.95], [0, 0.5, -0.98]], 0.34, 0.09)
    b.both(d => { b.ball(s.c, d * 0.24, 0.58, -1.0, 0.26, 0.06, 0.16, { r: [0.3, d * 0.5, d * 0.35] }); b.ball(s.c, d * 0.58, -0.24, 0.12, 0.26, 0.06, 0.15, { r: [0, d * 0.4, -d * 0.6] }) })
    for (const x of [-0.24, -0.08, 0.08, 0.24]) b.thread([[x, -0.24], [x * 0.9, -0.36], [x * 0.75, -0.46]], 0.01, 'f:#a9c2d6')
    b.face(0.34, 0.06, { r: 0.06, my: -0.1, w: 0.14, cheek: 0.03, cy: -0.06 }); b.tube('f:' + s.a, [[0, 0.44, 0.1], [0, 0.72, 0.1]], 0.05); b.both(d => b.tube('f:' + s.a, [[0, 0.68, 0.1], [d * 0.12, 0.88, 0.1], [d * 0.26, 0.82, 0.1], [d * 0.28, 0.72, 0.1]], 0.05, 0.065))
  },
  dino: (b, s) => dinoBody(b, s), dragon: (b, s) => dinoBody(b, s, true),
  turtle(b, s) {
    b.ball(s.b, 0, -0.26, 0, 0.56, 0.24, 0.6).ball(s.a, 0, -0.16, -0.05, 0.62, 0.52, 0.66, S).ring(s.d, 0, -0.24, -0.05, 0.61, 0.07, { r: [Math.PI / 2, 0, 0], s: [1, 1.07, 1] })
    for (const [t, e, r] of [[0, 1.57, 0.2], ...[0, 1, 2, 3, 4, 5].map(i => [i * 1.047, 0.72, 0.17]), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => [i * 0.785 + 0.39, 0.2, 0.12])]) { const d = [Math.cos(e) * Math.sin(t), Math.sin(e), Math.cos(e) * Math.cos(t)]; b.stick('k:' + s.d, b.hit([d[0] * 3, d[1] * 3 - 0.16, d[2] * 3 - 0.05], d.map(v => -v)), r, r, 0.035) }
    b.tube(s.c, [[0, -0.2, 0.45], [0, -0.05, 0.62]], 0.2).ball(s.c, 0, 0.08, 0.68, 0.31, 0.29, 0.29, S).face(0.14, 0.12, { my: 0.0, eye: 'sleep', cheek: 0.07, cy: 0.03, w: 0.08 })
    b.both(d => { b.ball(s.c, d * 0.56, -0.42, 0.4, 0.3, 0.09, 0.17, { r: [0, -d * 0.6, -d * 0.25] }); b.ball(s.c, d * 0.46, -0.42, -0.54, 0.2, 0.09, 0.15, { r: [0, d * 0.7, -d * 0.25] }) }).cone(s.c, 0, -0.38, -0.76, 0.08, 0.2, { r: [-1.8, 0, 0] })
  },
  owl(b, s) {
    b.lathe(s.c, [[0, -0.8], [0.36, -0.75], [0.52, -0.4], [0.5, 0.1], [0.46, 0.45], [0.28, 0.72], [0, 0.78]], S).ball(s.b, 0, -0.36, 0.14, 0.39, 0.42, 0.41, S)
    for (let r = 0; r < 4; r++) for (let i = -2; i <= 2; i++) { const x = (i + (r % 2) * 0.5) * 0.12, y = -0.16 - r * 0.12; if (Math.abs(x) < 0.27) b.thread([[x - 0.045, y + 0.02], [x, y - 0.03], [x + 0.045, y + 0.02]], 0.012, 'f:' + s.d) }
    b.both(d => { b.dot('f:' + s.b, d * 0.2, 0.32, 0.22, 0.22, 0.06); b.dot('f:' + s.a, d * 0.19, 0.32, 0.135, 0.135, 0.04, 0, 0.045); b.dot(EYE, d * 0.18, 0.32, 0.075, 0.08, 0.03, 0, 0.075); b.dot(SHINE, d * 0.18 + 0.025, 0.35, 0.022, 0.022, 0.012, 0, 0.102)
      b.spike(s.c, [d * 0.3, 0.6, 0.08], [d * 0.6, 1, 0.1], 0.13, 0.34, 0.6); b.ball(s.d, d * 0.5, -0.2, -0.02, 0.1, 0.42, 0.28, { r: [0.15, 0, d * 0.16] }); for (const k of [-1, 0, 1]) b.ball('f:' + s.a, d * 0.18 + k * 0.07, -0.78, 0.34, 0.04, 0.04, 0.09) })
    b.cone('f:' + s.a, 0, 0.2, 0.52, 0.07, 0.18, { r: [2.7, 0, 0], s: [1, 1, 0.8] })
  },
  elephant(b, s) {
    b.ball(s.c, 0, -0.36, 0, 0.44, 0.46, 0.42).ball(s.c, 0, 0.32, 0, 0.46, 0.44, 0.43, S); limbs(b, s.c, null)
    b.both(d => { b.ball(s.c, d * 0.6, 0.38, -0.08, 0.36, 0.4, 0.07, { r: [0, -d * 0.35, d * 0.15] }); b.ball('f:' + s.b, d * 0.61, 0.37, -0.03, 0.26, 0.3, 0.05, { r: [0, -d * 0.35, d * 0.15] }); b.tube('f:' + s.a, [[d * 0.17, 0.12, 0.36], [d * 0.2, 0.0, 0.5], [d * 0.2, 0.02, 0.6]], 0.045, 0.02); for (const k of [-1, 0, 1]) b.ball('f:' + s.a, d * 0.25 + k * 0.08, -0.77, 0.43, 0.042) })
    b.face(0.2, 0.42, { mouth: '', cheek: 0.1, cy: 0.29 }).tube(s.c, [[0, 0.26, 0.36], [0, 0.08, 0.56], [0, -0.12, 0.62], [0, -0.2, 0.74], [0, -0.1, 0.86]], 0.15, 0.085); b.ball('f:' + s.b, 0, -0.06, 0.9, 0.06, 0.06, 0.03, { r: [-1, 0, 0] }).tube(s.c, [[0, -0.4, -0.38], [0.05, -0.55, -0.56], [0.1, -0.7, -0.56]], 0.035)
  },
  giraffe(b, s) {
    b.ball(s.c, 0, -0.44, 0, 0.42, 0.4, 0.42, S).tube(s.c, [[0, -0.25, 0], [0, 0.15, 0.0], [0, 0.6, 0.04]], 0.23, 0.17, true)
    for (const [t, y, r] of [[0.3, 0.02, 0.07], [-0.6, 0.22, 0.075], [0.8, 0.32, 0.07], [2.4, 0.1, 0.08], [3.6, 0.32, 0.08], [1.6, 0.02, 0.08], [4.6, 0.05, 0.08], [0.95, -0.32, 0.12], [-1.0, -0.35, 0.13], [2.2, -0.4, 0.13], [3.3, -0.3, 0.12], [4.2, -0.5, 0.11], [1.6, -0.55, 0.1]]) b.spot('f:' + s.a, t, y, r, r * 1.15, 0.02, t)
    b.ball(s.c, 0, 0.72, 0.08, 0.25, 0.24, 0.27, S).ball(s.b, 0, 0.62, 0.3, 0.19, 0.14, 0.18, S); b.both(d => { b.dot(THREAD, d * 0.06, 0.66, 0.018, 0.022, 0.012); b.tube(s.c, [[d * 0.1, 0.9, 0], [d * 0.13, 1.06, 0]], 0.035); b.ball(s.d, d * 0.13, 1.09, 0, 0.065); b.ball(s.c, d * 0.32, 0.82, -0.02, 0.15, 0.07, 0.05, { r: [0, 0, d * 0.4] }) })
    b.face(0.15, 0.79, { r: 0.045, my: 0.58, cheek: 0 }); limbs(b, s.c, null, { ax: 0.32, ay: -0.32 }); b.both(d => b.ball(s.d, d * 0.25, -0.72, 0.42, 0.13, 0.13, 0.08)).tube(s.c, [[0, -0.4, -0.38], [0.1, -0.5, -0.56]], 0.03).ball(s.d, 0.13, -0.56, -0.6, 0.07)
    for (let i = 0; i < 6; i++) b.ball(s.d, 0, 0.82 - i * 0.15, -0.2, 0.05, 0.09, 0.07)
  },
  sheep(b, s) {
    const w = 'k:' + s.c; b.ball(w, 0, -0.06, -0.08, 0.5, 0.46, 0.5); for (const [x, y, z] of fib(34)) if (!(z > 0.72 && y > -0.2)) b.ball(w, x * 0.45, y * 0.42 - 0.06, z * 0.45 - 0.08, 0.18)
    b.ball('f:' + s.b, 0, 0.16, 0.42, 0.27, 0.32, 0.23, S); for (const [x, y, z, r] of [[0, 0.5, 0.36, 0.16], [-0.16, 0.43, 0.38, 0.13], [0.16, 0.43, 0.38, 0.13], [0, 0.42, 0.52, 0.11]]) b.ball(w, x, y, z, r)
    b.both(d => { b.ball('f:' + s.b, d * 0.35, 0.22, 0.34, 0.17, 0.07, 0.06, { r: [0, 0, -d * 0.45] }); for (const z of [-0.36, 0.26]) b.tube('f:' + s.b, [[d * 0.24, -0.4, z], [d * 0.26, -0.72, z]], 0.095); b.dot(SHINE, d * 0.12, 0.2, 0.06, 0.065, 0.02); b.dot(EYE, d * 0.115, 0.2, 0.038, 0.044, 0.02, 0, 0.016); b.dot(BLUSH, d * 0.17, 0.09, 0.05, 0.032, 0.012) }).thread([[-0.05, 0.05], [0, 0.02], [0.05, 0.05]], 0.012, 'f:#f7dfe0')
  },
  hedgehog(b, s) {
    b.ball(s.a, 0, -0.06, -0.04, 0.52, 0.5, 0.52); for (const [x, y, z] of fib(110)) if (z < 0.42 + y * 0.25 && y > -0.75) b.spike(y > 0.3 ? s.c : z < -0.3 ? s.a : s.c, [x * 0.5, y * 0.48 - 0.06, z * 0.5 - 0.04], [x, y + 0.15, z - 0.25], 0.085, 0.26)
    b.ball(s.b, 0, -0.14, 0.18, 0.44, 0.42, 0.42, S).tube(s.b, [[0, -0.12, 0.5], [0, -0.09, 0.7]], 0.16, 0.08, true).ball(EYE, 0, -0.07, 0.78, 0.065)
    b.face(0.19, 0.0, { my: -0.28, w: 0.08, cheek: 0.07, cy: -0.12 }).both(d => { b.ball(s.a, d * 0.34, 0.26, 0.28, 0.11, 0.11, 0.05); b.ball(s.b, d * 0.24, -0.56, 0.32, 0.13, 0.09, 0.18); b.ball(s.b, d * 0.36, -0.3, 0.46, 0.09, 0.07, 0.12, { r: [0, 0, d * 0.4] }) })
    b.ball('s:#d8402f', 0, 0.5, -0.02, 0.17, 0.15, 0.17).tube('f:#5fae62', [[0, 0.62, -0.02], [0.05, 0.76, -0.02]], 0.02).ball('f:#5fae62', 0.13, 0.72, -0.02, 0.09, 0.03, 0.05, { r: [0, 0, 0.4] })
  },
  bee(b, s) {
    b.ball(s.c, 0, -0.32, 0, 0.44, 0.46, 0.42, S); for (const y of [0.0, -0.3, -0.58]) { const k = Math.sqrt(1 - ((y + 0.32) / 0.46) ** 2); b.ring(s.d, 0, y, 0, 0.43 * k, 0.055, { r: [Math.PI / 2, 0, 0], s: [1, 0.96, 1.3] }) }
    b.ball(s.c, 0, 0.36, 0.02, 0.44, 0.4, 0.41, S).face(0.18, 0.36, { eye: 'joy', r: 0.07, my: 0.24, w: 0.09 }).cone('f:' + s.d, 0, -0.62, -0.38, 0.07, 0.24, { r: [-2.1, 0, 0] })
    b.both(d => { b.tube('f:' + s.d, [[d * 0.13, 0.7, 0.08], [d * 0.18, 0.9, 0.12], [d * 0.28, 0.96, 0.16]], 0.022); b.ball(s.d, d * 0.3, 0.97, 0.17, 0.065); b.ball('f:' + s.a, d * 0.52, 0.1, -0.36, 0.42, 0.24, 0.035, { r: [0, d * 0.35, d * 0.55] }); b.ball('f:' + s.a, d * 0.42, -0.26, -0.36, 0.28, 0.17, 0.03, { r: [0, d * 0.35, -d * 0.2] }); b.ball(s.d, d * 0.22, -0.72, 0.24, 0.12, 0.09, 0.14); b.ball(s.d, d * 0.42, -0.12, 0.2, 0.1, 0.09, 0.12) })
  },
  snail(b, s) {
    const p = []; for (let i = 0; i <= 26; i++) { const t = i / 26, a = t * 13 - 1.1, r = 0.02 + 0.34 * t; p.push([(1 - t) * 0.16, 0.1 + Math.sin(a) * r, -0.24 + Math.cos(a) * r]) }
    const q = p.map(([x, y, z]) => [-x, y, z]); b.tube('k:' + s.a, p, 0.05, 0.23).tube('k:' + s.d, q, 0.05, 0.17)
    b.tube(s.c, [[0, -0.62, -0.95], [0, -0.58, -0.3], [0, -0.55, 0.3], [0, -0.3, 0.6], [0, 0.05, 0.66]], 0.07, 0.22).ball(s.c, 0, 0.1, 0.66, 0.27, 0.26, 0.25, S)
    b.both(d => { b.tube(s.c, [[d * 0.12, 0.28, 0.66], [d * 0.18, 0.52, 0.7]], 0.045); b.ball(SHINE, d * 0.18, 0.6, 0.7, 0.115); b.ball(EYE, d * 0.17, 0.6, 0.785, 0.055, 0.06, 0.04); b.dot(BLUSH, d * 0.17, 0.08, 0.055, 0.035, 0.012) }).thread([[-0.09, 0.08], [-0.03, 0.03], [0.03, 0.03], [0.09, 0.08]], 0.014)
  },
  koala(b, s) {
    b.ball(s.c, 0, -0.36, 0, 0.42, 0.45, 0.4).ball(s.b, 0, -0.34, 0.12, 0.3, 0.34, 0.31).ball(s.c, 0, 0.32, 0, 0.5, 0.43, 0.43, S); limbs(b, s.c, s.d, { ax: 0.38 })
    b.both(d => { for (const [x, y, z, r] of [[0.52, 0.58, -0.04, 0.2], [0.68, 0.62, -0.04, 0.13], [0.66, 0.44, -0.04, 0.14], [0.5, 0.74, -0.04, 0.13], [0.62, 0.73, -0.06, 0.1]]) b.ball(s.c, d * x, y, z, r, r, r * 0.7); b.ball(s.b, d * 0.54, 0.58, 0.07, 0.14, 0.15, 0.06) })
    b.ball(s.d, 0, 0.28, 0.44, 0.105, 0.16, 0.09).face(0.22, 0.38, { my: 0.07, w: 0.06, cheek: 0.09, cy: 0.24 })
    b.tube('f:' + s.a, [[0.3, -0.62, 0.52], [0.36, -0.3, 0.5], [0.48, 0.02, 0.52]], 0.022); for (const [x, y, a] of [[0.5, 0.06, 0.5], [0.3, -0.2, -0.9], [0.52, -0.2, 0.9]]) b.ball('f:' + s.a, x, y, 0.53, 0.06, 0.15, 0.022, { r: [0, 0, -a] })
  },
  sloth(b, s) {
    b.lathe(s.c, [[0, -0.8], [0.34, -0.76], [0.48, -0.45], [0.44, -0.05], [0.3, 0.15], [0, 0.2]], S).ball(s.c, 0, 0.36, 0, 0.45, 0.4, 0.4, S).ball(s.b, 0, 0.33, 0.12, 0.36, 0.3, 0.31, S)
    b.both(d => { b.dot('f:' + s.d, d * 0.2, 0.34, 0.13, 0.075, 0.02, -d * 0.45); b.dot(EYE, d * 0.17, 0.36, 0.042, 0.046, 0.03, 0, 0.014); b.dot(SHINE, d * 0.17 + 0.012, 0.378, 0.013, 0.013, 0.01, 0, 0.04)
      b.tube(s.c, [[d * 0.36, 0.0, 0.02], [d * 0.58, -0.22, 0.2], [d * 0.36, -0.42 + d * 0.06, 0.5], [d * -0.06, -0.38 + d * 0.06, 0.58]], 0.14, 0.11); for (const k of [-1, 0, 1]) b.ball('f:' + s.b, d * -0.17, -0.38 + d * 0.06 + k * 0.06, 0.6, 0.08, 0.026, 0.03)
      b.tube(s.c, [[d * 0.24, -0.7, 0.05], [d * 0.34, -0.74, 0.36]], 0.15, 0.13); for (const k of [-1, 0, 1]) b.ball('f:' + s.b, d * 0.35 + k * 0.06, -0.72, 0.5, 0.026, 0.03, 0.08) })
    b.dot('f:' + s.d, 0, 0.27, 0.07, 0.05, 0.05).thread([[-0.13, 0.2], [-0.05, 0.14], [0.05, 0.14], [0.13, 0.2]], 0.014); for (const x of [-0.08, 0, 0.08]) b.tube(s.c, [[x, 0.72, 0.1], [x * 1.6, 0.68, 0.28], [x * 1.9, 0.6, 0.36]], 0.06, 0.025)
  },
  flamingo(b, s) {
    b.ball(s.c, 0, -0.3, -0.06, 0.4, 0.37, 0.48).tube(s.c, [[0, -0.24, 0.24], [0, -0.05, 0.5], [0, 0.2, 0.42], [0, 0.42, 0.16], [0, 0.62, 0.16]], 0.17, 0.13).ball(s.c, 0, 0.66, 0.24, 0.23, 0.22, 0.25, S)
    b.tube('f:' + s.b, [[0, 0.6, 0.44], [0, 0.57, 0.58]], 0.09, 0.075).tube('f:' + s.d, [[0, 0.56, 0.6], [0, 0.46, 0.68]], 0.074, 0.035).face(0.13, 0.72, { r: 0.042, mouth: '', cheek: 0.045, cy: 0.62 })
    b.both(d => { for (const [y, z, l, m] of [[-0.22, -0.1, 0.36, s.a], [-0.3, -0.2, 0.32, s.c], [-0.38, -0.28, 0.26, s.a]]) b.ball(m, d * 0.38, y, z, 0.09, 0.15, l, { r: [0.35, d * 0.12, 0] }); b.tube('f:' + s.a, [[d * 0.15, -0.6, 0.02], [d * 0.18, -0.78, 0.2], [d * 0.2, -0.84, 0.44]], 0.045); b.ball('f:' + s.a, d * 0.2, -0.85, 0.52, 0.12, 0.035, 0.12) })
    for (const x of [-0.12, 0, 0.12]) b.spike(s.a, [x, -0.2, -0.46], [x * 2, 0.6, -1], 0.09, 0.3); for (const x of [-0.05, 0.03]) b.tube(s.a, [[0, 0.86, 0.2], [x, 1.0, 0.16]], 0.035, 0.02)
  },
  cactus(b, s) {
    b.lathe(s.d, [[0, -0.84], [0.28, -0.84], [0.33, -0.7], [0.39, -0.42], [0.36, -0.36], [0, -0.38]]).ring(s.d, 0, -0.38, 0, 0.39, 0.065, { r: [Math.PI / 2, 0, 0] }).ball('k:#7b5338', 0, -0.36, 0, 0.36, 0.06, 0.36)
    b.lathe(s.c, [[0, -0.4], [0.3, -0.38], [0.4, -0.1], [0.42, 0.22], [0.32, 0.54], [0, 0.68]], { ...S, flute: [12, 0.055] })
    b.tube(s.c, [[0.34, -0.02, 0], [0.62, 0.02, 0], [0.66, 0.3, 0]], 0.12, 0.11).tube(s.c, [[-0.34, 0.16, 0], [-0.58, 0.2, 0], [-0.62, 0.42, 0]], 0.1, 0.09)
    b.face(0.16, 0.18, { r: 0.05, mouth: 'w', my: 0.07 }); for (let i = 0; i < 26; i++) { const t = i * 2.4, y = -0.22 + i % 6 * 0.13; if (Math.cos(t) < 0.75) b.spot('f:' + s.b, t, y, 0.022, 0.035) }
    for (let i = 0; i < 6; i++) { const a = i * 1.047; b.ball('f:' + s.a, Math.cos(a) * 0.12, 0.74, Math.sin(a) * 0.12, 0.1, 0.045, 0.075, { r: [0, -a, 0.5] }) } b.ball('f:#ffd84a', 0, 0.76, 0, 0.065).ball('f:' + s.a, 0.66, 0.44, 0, 0.07)
  },
  mushroom(b, s) {
    b.lathe(s.b, [[0, -0.8], [0.34, -0.78], [0.44, -0.55], [0.34, -0.15], [0.28, 0.12], [0, 0.2]], S).lathe(s.c, [[0, 0.02], [0.4, 0.0], [0.68, 0.06], [0.66, 0.26], [0.44, 0.58], [0.2, 0.74], [0, 0.78]], S)
    b.lathe('f:' + s.b, [[0, 0.0], [0.3, -0.02], [0.58, 0.02]], { flute: [24, 0.03] }); for (const [t, y, r] of [[0.1, 0.42, 0.14], [0.95, 0.28, 0.12], [-0.8, 0.3, 0.13], [2, 0.42, 0.14], [3, 0.3, 0.13], [4.2, 0.45, 0.13], [1.5, 0.52, 0.08], [-0.35, 0.63, 0.08], [5.2, 0.16, 0.07], [0.45, 0.14, 0.07]]) b.spot('f:' + s.a, t, y, r, r, 0.03)
    b.face(0.15, -0.32, { r: 0.055, mouth: 'o', my: -0.45, w: 0.07, cheek: 0.09, cy: -0.42 }).both(d => { b.tube(s.b, [[d * 0.36, -0.38, 0.06], [d * 0.52, -0.48, 0.18]], 0.085, 0.075); b.ball(s.b, d * 0.18, -0.78, 0.26, 0.14, 0.09, 0.17) })
  },
  avocado(b, s) {
    const p = [[0, -0.76], [0.36, -0.7], [0.52, -0.36], [0.42, 0.08], [0.3, 0.4], [0.2, 0.62], [0, 0.72]]
    b.lathe(s.c, p, { s: [1, 1, 0.8] }).lathe('f:' + s.b, p.map(([r, y]) => [r * 0.86, y * 0.9]), { s: [1, 1, 0.62], z: 0.2, solid: true }).ball(s.a, 0, -0.3, 0.42, 0.25, 0.25, 0.2)
    b.face(0.12, 0.2, { r: 0.045, my: 0.1, w: 0.055, cheek: 0.07, cy: 0.12 }).both(d => { b.tube('f:' + s.c, [[d * 0.42, -0.1, 0.1], [d * 0.62, -0.14, 0.2], [d * 0.66, 0.06, 0.26]], 0.05); b.ball(s.c, d * 0.66, 0.1, 0.27, 0.08); b.tube('f:' + s.c, [[d * 0.2, -0.7, 0.1], [d * 0.22, -0.84, 0.18]], 0.055); b.ball(s.c, d * 0.23, -0.85, 0.27, 0.11, 0.07, 0.15) })
    b.tube('f:' + s.a, [[0, 0.7, 0], [0.02, 0.86, 0]], 0.03).ball('f:#7cbf57', 0.13, 0.86, 0, 0.13, 0.03, 0.07, { r: [0, 0, 0.35] })
  },
  toast(b, s) {
    b.geo(s.c, new RoundedBoxGeometry(0.96, 0.98, 0.42, 5, 0.16), 0, -0.12, 0).geo('f:' + s.b, new RoundedBoxGeometry(0.82, 0.86, 0.42, 5, 0.14), 0, -0.13, 0.035, S)
    b.both(d => { b.ball(s.c, d * 0.29, 0.37, 0, 0.29, 0.23, 0.21); b.ball('f:' + s.b, d * 0.27, 0.33, 0.045, 0.235, 0.18, 0.205, S); b.tube(s.c, [[d * 0.46, -0.1, 0.02], [d * 0.66, -0.24, 0.12]], 0.075); b.tube(s.c, [[d * 0.22, -0.56, 0], [d * 0.22, -0.74, 0.08]], 0.09); b.ball(s.c, d * 0.22, -0.76, 0.16, 0.12, 0.09, 0.17) })
    b.geo('s:' + s.a, new RoundedBoxGeometry(0.32, 0.24, 0.1, 4, 0.04), 0.12, 0.34, 0.28, { r: [0, 0, 0.25] }).ball('s:' + s.a, 0.2, 0.18, 0.255, 0.06, 0.1, 0.03).face(0.2, -0.04, { r: 0.06, mouth: 'w', my: -0.18, w: 0.1, cheek: 0.09, cy: -0.17 })
  },
  donut(b, s) {
    b.ring(s.c, 0, 0, 0, 0.44, 0.27, {}); const g = new THREE.TorusGeometry(0.44, 0.275, 18, 60), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y), k = 1 + 0.035 * Math.cos(9 * Math.atan2(y, x)) * (r > 0.44 ? 1 : 0.4); p.setXYZ(i, x * k, y * k, p.getZ(i) * 0.92) } g.computeVertexNormals(); b.geo('s:' + s.b, g, 0, 0, 0.055, S)
    const cs = ['s:#ffffff', 's:#ffe066', 's:#6fd0c5', 's:#7a5cff']; for (let i = 0; i < 30; i++) { const a = i * 2.4, r = 0.3 + (i * 7 % 10) / 10 * 0.3, x = Math.cos(a) * r, y = Math.sin(a) * r; if (y > -0.2 || Math.abs(x) > 0.36) b.dot(cs[i % 4], x, y, 0.045, 0.016, 0.02, i) }
    b.face(0.14, -0.4, { r: 0.045, my: -0.5, w: 0.05, cheek: 0.08, cy: -0.48 }).both(d => { b.tube(s.c, [[d * 0.68, -0.1, 0], [d * 0.84, -0.02, 0.1]], 0.08); b.tube(s.c, [[d * 0.22, -0.64, 0], [d * 0.24, -0.78, 0.12]], 0.085, 0.1) })
  },
  ghost(b, s) {
    b.lathe(s.c, [[0, -0.6], [0.4, -0.66], [0.62, -0.78], [0.52, -0.4], [0.47, 0.1], [0.42, 0.46], [0.24, 0.7], [0, 0.78]], { ...S, flute: [8, 0.13, -0.25] })
    b.both(d => b.tube(s.c, [[d * 0.42, -0.1, 0.12], [d * 0.56, -0.1, 0.34], [d * 0.36, 0.04, 0.5]], 0.12, 0.09)).face(0.17, 0.28, { r: 0.06, mouth: 'o', my: 0.13, w: 0.06, cheek: 0.1, cy: 0.18 })
    b.ball('f:' + s.a, 0, 0.78, 0.0, 0.3, 0.035, 0.3, { r: [0.1, 0, -0.2] }).geo('f:' + s.a, new THREE.CylinderGeometry(0.17, 0.2, 0.28, 24), 0.03, 0.92, -0.01, { r: [0.1, 0, -0.2] }).ring('f:#ffffff', 0.008, 0.83, 0.0, 0.195, 0.03, { r: [Math.PI / 2 + 0.1, 0.2, 0] })
  },
  unicorn(b, s) {
    b.ball(s.c, 0, -0.36, 0, 0.42, 0.45, 0.42).ball(s.b, 0, -0.34, 0.13, 0.3, 0.34, 0.31).ball(s.c, 0, 0.4, 0, 0.4, 0.39, 0.38, S).ball(s.b, 0, 0.24, 0.32, 0.26, 0.2, 0.22, S); limbs(b, s.c, null); b.both(d => { b.ball('m:' + s.a, d * 0.25, -0.72, 0.42, 0.14, 0.14, 0.06); b.dot(THREAD, d * 0.08, 0.27, 0.02, 0.028, 0.012); b.spike(s.c, [d * 0.27, 0.68, 0], [d * 0.4, 1, 0], 0.11, 0.28, 0.7); b.spike('f:' + s.b, [d * 0.275, 0.69, 0.04], [d * 0.4, 1, 0.1], 0.06, 0.2, 0.7) })
    b.face(0.23, 0.46, { eye: 'joy', r: 0.065, my: 0.17, w: 0.08, cheek: 0.05, cy: 0.33 }); b.cone('m:' + s.a, 0, 0.98, 0.16, 0.085, 0.46, { r: [0.25, 0, 0] }); for (let i = 0; i < 4; i++) b.ring('m:' + s.a, 0, 0.83 + i * 0.09, 0.125 + i * 0.023, 0.08 - i * 0.016, 0.014, { r: [Math.PI / 2 + 0.45, 0, 0] })
    RAINBOW.forEach((c, i) => { const y = 0.78 - i * 0.17; b.ball(c, 0.03, y, -0.22 - Math.sin(i / 5 * 3) * 0.18, 0.16, 0.14, 0.17); b.tube(c, [[(i - 2.5) * 0.05, -0.42, -0.38], [(i - 2.5) * 0.09, -0.3, -0.62], [(i - 2.5) * 0.13, -0.6, -0.8]], 0.055, 0.025) }); b.ball(RAINBOW[0], -0.1, 0.78, 0.18, 0.13, 0.1, 0.12).ball(RAINBOW[4], 0.1, 0.78, 0.18, 0.12, 0.09, 0.11)
  },
  astronaut(b, s) {
    b.ball(s.c, 0, -0.38, 0, 0.41, 0.42, 0.38, S); limbs(b, s.c, null, { ax: 0.38 }); b.ball('f:#f3cfae', 0, 0.36, 0.05, 0.37, 0.37, 0.36, S).face(0.15, 0.37, { my: 0.23 }).ball('#6b4635', 0, 0.44, -0.04, 0.39, 0.36, 0.36)
    b.geo(s.c, new THREE.SphereGeometry(0.54, 30, 20, 0, 6.2832, 0, 2.05), 0, 0.36, -0.02, { r: [-1.35, 0, 0] }).ring('f:' + s.a, 0, 0.36, 0.2, 0.47, 0.05, { r: [0, 0, 0] }).ring('f:' + s.b, 0, -0.08, 0, 0.3, 0.07, { r: [Math.PI / 2, 0, 0] })
    b.geo('f:' + s.d, new RoundedBoxGeometry(0.34, 0.24, 0.08, 3, 0.03), 0, -0.36, 0.37, { r: [0.02, 0, 0] }); for (const [i, c] of [[-1, '#e8503a'], [0, '#ffd23f'], [1, '#62b58a']]) b.ball('s:' + c, i * 0.09, -0.36, 0.42, 0.03); b.geo('f:' + s.b, new RoundedBoxGeometry(0.6, 0.62, 0.28, 4, 0.08), 0, -0.3, -0.42)
    b.both(d => { b.ball('f:' + s.a, d * 0.46, -0.44, 0.29, 0.12); b.ball('f:' + s.d, d * 0.25, -0.78, 0.3, 0.17, 0.09, 0.21); b.ball('f:' + s.b, d * 0.55, 0.36, -0.02, 0.07, 0.15, 0.15) }).tube('f:' + s.b, [[0.5, 0.42, -0.02], [0.6, 0.86, -0.02]], 0.02).ball('s:' + s.a, 0.6, 0.9, -0.02, 0.055)
  },
}
// 사진 인형: 가운데 얼굴 자리는 비워 두고 귀·옷만 바꾼다
function photoBody(b, s) {
  const c = s.color, ear = s.ear || s.belly, k = s.shape, dark = '#43342f'
  b.lathe(c, [[0, -0.8], [0.34, -0.76], [0.44, -0.45], [0.36, -0.1], [0.26, 0.05], [0, 0.1]], S).ball(s.belly, 0, -0.4, 0.19, 0.32, 0.33, 0.31, S).ball(k === 'sheepsuit' ? 'k:' + c : c, 0, HEAD.y, 0, HEAD.r, HEAD.r, HEAD.r); limbs(b, c, s.belly)
  if (k !== 'dinosuit' && k !== 'beesuit') b.ball(k === 'bunny' ? s.belly : c, 0, -0.5, -0.42, 0.13)
  b.both(d => {
    if (k === 'bear') b.ball(c, d * 0.38, 0.78, -0.04, 0.18, 0.18, 0.1).ball('f:' + ear, d * 0.38, 0.78, 0.04, 0.11, 0.11, 0.05)
    if (k === 'bunny') b.tube(c, [[d * 0.18, 0.8, -0.06], [d * 0.26, 1.0, -0.06], [d * 0.4, 1.1, 0.02], [d * 0.52, 0.95, 0.1]], 0.11, 0.1)
    if (k === 'dog') b.tube(c, [[d * 0.36, 0.76, -0.05], [d * 0.58, 0.62, -0.02], [d * 0.62, 0.26, 0.02]], 0.1, 0.15)
    if (k === 'cat') b.spike(c, [d * 0.33, 0.76, -0.05], [d * 0.45, 1, 0], 0.18, 0.34, 0.8).spike('f:' + ear, [d * 0.33, 0.775, 0.02], [d * 0.45, 1, 0.1], 0.1, 0.24, 0.8)
    if (k === 'beesuit') { b.tube('f:' + dark, [[d * 0.16, 0.84, 0], [d * 0.22, 1.04, 0.06]], 0.022).ball(dark, d * 0.24, 1.09, 0.08, 0.075); b.ball('f:#eaf6ff', d * 0.56, 0.02, -0.38, 0.4, 0.22, 0.035, { r: [0, d * 0.35, d * 0.5] }) }
    if (k === 'sheepsuit') b.ball('f:' + ear, d * 0.6, 0.4, -0.02, 0.17, 0.08, 0.07, { r: [0, 0, -d * 0.5] })
  })
  if (k === 'cat') b.tube(c, [[0, -0.55, -0.35], [0.2, -0.5, -0.62], [0.42, -0.2, -0.55], [0.42, 0.02, -0.45]], 0.07)
  if (k === 'beesuit') for (const [y, r] of [[-0.24, 0.41], [-0.52, 0.45]]) b.ring(dark, 0, y, 0.02, r, 0.055, { r: [Math.PI / 2, 0, 0], s: [1, 1.04, 1.2] })
  if (k === 'dinosuit') { b.tube(c, [[0, -0.55, -0.25], [0.05, -0.66, -0.62], [0.25, -0.55, -0.9]], 0.24, 0.06); for (const [y, z, dy, dz] of [[0.88, 0.06, 1, 0], [0.78, -0.3, 0.8, -1], [0.44, -0.5, 0.1, -1], [0.02, -0.4, 0, -1], [-0.32, -0.42, 0.5, -1]]) b.spike('f:' + ear, [0, y, z], [0, dy, dz], 0.14, 0.27, 0.35) }
  if (k === 'sheepsuit') for (const [x, y, z] of fib(46)) if (z < 0.35 || y > 0.72) b.ball('k:' + c, x * 0.5, y * 0.5 + HEAD.y, z * 0.5 - (y > 0.72 ? 0.06 : 0.02), 0.13)
}

// 사진 얼굴 → 가장자리가 부드럽게 사라지는 타원 텍스처. 타원 바깥(배경)은 버린다.
export const FACE_ASPECT = 0.86
export function faceTexture(img) {
  const n = 384, c = document.createElement('canvas'); c.width = c.height = n
  const g = c.getContext('2d'); g.drawImage(img, 0, 0, n, n)
  g.globalCompositeOperation = 'destination-in'
  g.translate(n / 2, n / 2); g.scale(FACE_ASPECT, 1)
  const m = g.createRadialGradient(0, 0, 0, 0, 0, n / 2)
  m.addColorStop(0.86, '#000'); m.addColorStop(0.99, 'rgba(0,0,0,0)')
  g.fillStyle = m; g.fillRect(-n, -n, n * 2, n * 2)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  return t
}
// 머리 앞면 곡면에 정면 투영한 얼굴 판
const faceGeo = (() => {
  const R = HEAD.r + 0.008, g = new THREE.RingGeometry(0.001, 0.485, 48, 14), p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.sqrt(R * R - x * x - y * y)) }
  g.computeVertexNormals(); return g
})()

const sewn = new Map()   // 같은 인형은 모양을 한 번만 만든다
export function buildPlush(spec, faceTex) {
  const key = spec.color ? `${spec.shape}|${spec.color}` : spec.id
  if (!sewn.has(key)) { const b = new Sew(); (MODELS[spec.shape] || photoBody)(b, spec); b.tag(0.46, -0.52, -0.1); sewn.set(key, b.done()) }
  const root = new THREE.Group()
  for (const { m, g } of sewn.get(key)) { const o = new THREE.Mesh(g, mat(m)); o.castShadow = o.receiveShadow = true; root.add(o) }
  if (faceTex) {
    const m = new THREE.Mesh(faceGeo, new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.9, bumpMap: fur, bumpScale: 0.4, emissive: '#fff', emissiveMap: faceTex, emissiveIntensity: 0.1, depthWrite: false }))
    m.position.y = HEAD.y; m.receiveShadow = true; m.userData.own = true; root.add(m)
  }
  return root
}
export function disposePlush(g) { g.traverse(o => { if (o.userData.own) o.material.dispose() }) }

// 사진첩 그림, 미리보기, 획득 장면을 그리는 작은 스튜디오
export class Studio {
  constructor() {
    this.r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
    this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.1
    this.scene = new THREE.Scene()
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#b9a892', 2.1))
    const k = new THREE.DirectionalLight('#fff4e2', 2.4); k.position.set(2, 3, 4); this.scene.add(k)
    this.cam = new THREE.PerspectiveCamera(30, 1, 0.1, 30); this.cam.position.set(0, 0.5, 4.5); this.cam.lookAt(0, 0.08, 0)
    this.thumbs = new Map(); this.el = this.r.domElement; this.live = null
  }
  thumb(spec, tex) {
    const key = spec.id
    if (this.thumbs.has(key)) return this.thumbs.get(key)
    if (this.live) this.live.visible = false
    const g = buildPlush(spec, tex); g.rotation.y = tex ? 0.25 : 0.5; this.scene.add(g)
    this.r.setPixelRatio(1); this.r.setSize(240, 240, false); this.cam.aspect = 1; this.cam.updateProjectionMatrix()
    this.r.render(this.scene, this.cam)
    const url = this.el.toDataURL(); this.scene.remove(g); disposePlush(g)
    if (this.live) this.live.visible = true
    this.thumbs.set(key, url); return url
  }
  show(box, spec, tex) { this.hide(); this.live = buildPlush(spec, tex); this.scene.add(this.live); box.append(this.el); this.box = box; this.t = 0 }
  hide() { if (this.live) { this.scene.remove(this.live); disposePlush(this.live); this.live = null; this.el.remove() } }
  tick(dt) {
    if (!this.live) return
    const w = this.box.clientWidth, h = this.box.clientHeight; if (!w || !h) return
    this.t += dt; this.live.rotation.y = Math.sin(this.t * 1.3) * 0.75; this.live.position.y = Math.sin(this.t * 2.6) * 0.03
    this.r.setPixelRatio(Math.min(devicePixelRatio, 2)); this.r.setSize(w, h, false)
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.r.render(this.scene, this.cam)
  }
}
