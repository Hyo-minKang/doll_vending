import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import RAPIER from '@dimforge/rapier3d-compat'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { buildPlush, disposePlush, ballsOf } from './plush.js'

const H = 1 / 60, HALF = 3, HOLE = { x: 0.95, z: 0.95 }      // 배출구: x>HOLE.x, z>HOLE.z
const WALL_H = 0.9, REST_Y = 5.35, REACH = 1.02, LIMIT = 2.35, HOME = { x: 2, z: 2 }
export const AIM_TIME = 30, MACHINE = 20
// 충돌 그룹: 벽 1, 인형 2, 집게 4, 잡힌 인형 8
const grp = (me, hits) => (me << 16) | hits
const G_WALL = grp(1, 2 | 8), G_DOLL = grp(2, 1 | 2 | 4 | 8), G_CLAW = grp(4, 2), G_HELD = grp(8, 1 | 2)
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = THREE.MathUtils.lerp

// 집게 중심에서 벗어난 거리 → 끝까지 잡고 있을 확률
export const holdChance = d => clamp(1.12 - d * 1.9, 0.12, 0.95)

export class World {
  static async create(canvas, on) { await RAPIER.init(); return new World(canvas, on) }
  constructor(canvas, on) {
    this.on = on; this.dolls = []; this.input = { x: 0, y: 0 }; this.acc = 0; this.time = AIM_TIME
    this.claw = { x: HOME.x, y: REST_Y, z: HOME.z, vx: 0, vz: 0, open: 1 }; this.phase = 'aim'; this.pt = 0
    this.yaw = this.yawTo = -0.38; this.pitch = this.pitchTo = 0.4; this.zoom = this.zoomTo = 1
    this.initScene(canvas); this.initPhysics(); this.initCabinet(); this.initClaw(); this.resize()
  }

  initScene(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true })
    r.shadowMap.enabled = true; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.95
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color('#d7e3e8')
    const pm = new THREE.PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.4
    this.cam = new THREE.PerspectiveCamera(38, 1, 0.1, 80)
    s.add(new THREE.HemisphereLight('#ffffff', '#d8c3a0', 1.0))
    const top = new THREE.SpotLight('#fff6e6', 130, 22, 0.75, 0.6, 1.7); top.position.set(-1, 8.6, 2.2); top.target.position.set(0, 0, 0)
    top.castShadow = true; top.shadow.mapSize.set(2048, 2048); top.shadow.bias = -0.0004; top.shadow.normalBias = 0.03; top.shadow.radius = 5
    s.add(top, top.target)
    const front = new THREE.DirectionalLight('#fff3e0', 1.1); front.position.set(-3, 6, 9); s.add(front)
  }

  initPhysics() {
    const w = this.w = new RAPIER.World({ x: 0, y: -14, z: 0 }); w.timestep = H
    const fixed = w.createRigidBody(RAPIER.RigidBodyDesc.fixed())
    const box = (x0, x1, y0, y1, z0, z1) => w.createCollider(RAPIER.ColliderDesc.cuboid((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2)
      .setTranslation((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).setFriction(0.8).setCollisionGroups(G_WALL), fixed)
    this.box = box
    box(-HALF, HOLE.x, -1, 0, -HALF, HALF); box(HOLE.x, HALF, -1, 0, -HALF, HOLE.z)           // ㄱ자 바닥
    box(-HALF - 1, -HALF, -6, 12, -HALF, HALF); box(HALF, HALF + 1, -6, 12, -HALF, HALF)       // 유리벽
    box(-HALF, HALF, -6, 12, -HALF - 1, -HALF); box(-HALF, HALF, -6, 12, HALF, HALF + 1)
    box(HOLE.x - 0.07, HOLE.x, 0, WALL_H, HOLE.z, HALF); box(HOLE.x - 0.07, HALF, 0, WALL_H, HOLE.z - 0.07, HOLE.z)
    this.grip = w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased())
    this.tips = [0, 1, 2, 3].map(() => {
      const b = w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, REST_Y, 0))
      w.createCollider(RAPIER.ColliderDesc.ball(0.09).setFriction(0.3).setCollisionGroups(G_CLAW), b); return b
    })
  }

  // 커다란 카메라처럼 생긴 기계: 남색 가죽 몸통, 렌즈, 크림색 금속, 지붕 위 뷰파인더와 셔터
  initCabinet() {
    const S = this.scene, std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...o })
    const mesh = (geo, mat, x, y, z, sh = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sh; m.receiveShadow = true; S.add(m); return m }
    const bx = (a, b, c) => new THREE.BoxGeometry(a, b, c), rb = (a, b, c, r = 0.12) => new RoundedBoxGeometry(a, b, c, 5, r)
    const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
    const leatherT = cv(256, 256, (g, n) => { g.fillStyle = '#808080'; g.fillRect(0, 0, n, n); for (let i = 0; i < 2600; i++) { const v = Math.random() * 255 | 0; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.beginPath(); g.arc(Math.random() * n, Math.random() * n, 1 + Math.random() * 3, 0, 7); g.fill() } }); leatherT.wrapS = leatherT.wrapT = THREE.RepeatWrapping; leatherT.repeat.set(4, 3)
    const navy = std('#223358', { roughness: 0.75, bumpMap: leatherT, bumpScale: 3 }), cream = std('#f3efe4', { roughness: 0.35, metalness: 0.1 }), ink = std('#14213d'), coral = std('#e8503a', { roughness: 0.4 }), o = 3.35

    // 사진관 방: 바둑판 바닥과 액자가 걸린 둥근 벽
    const tiles = cv(512, 512, (g, n) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#f4efe3' : '#b9ccd2'; g.fillRect(i * n / 8, j * n / 8, n / 8, n / 8) } }); tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping; tiles.repeat.set(4, 4)
    mesh(new THREE.CircleGeometry(24, 60), std('#ffffff', { map: tiles, roughness: 0.6 }), 0, -5, 0, false).rotation.x = -Math.PI / 2
    const wall = cv(4096, 1024, (g, w, h) => {
      g.fillStyle = '#cfdfe3'; g.fillRect(0, 0, w, h); g.fillStyle = '#c5d7dc'; for (let x = 0; x < w; x += 128) g.fillRect(x, 0, 64, h)
      g.fillStyle = '#e9dfca'; g.fillRect(0, h * 0.74, w, h * 0.26); g.fillStyle = '#f7f1e2'; g.fillRect(0, h * 0.72, w, 22); g.strokeStyle = '#d8cbb0'; g.lineWidth = 4; for (let x = 0; x < w; x += 128) g.strokeRect(x + 14, h * 0.78, 100, h * 0.18)
      const tint = ['#f6c653', '#ff93b4', '#8fc9b0', '#8db7dd', '#f0906f', '#c3b1ec']
      for (let i = 0; i < 18; i++) { const big = i % 3 === 0, fw = big ? 190 : 130, fh = big ? 230 : 130, x = i * w / 18 + 20, y = big ? 230 : 210 + (i % 3 - 1) * 160; g.fillStyle = i % 2 ? '#8a5f3c' : '#14213d'; g.fillRect(x, y, fw, fh); g.fillStyle = '#fffaf0'; g.fillRect(x + 10, y + 10, fw - 20, fh - 20); g.fillStyle = tint[i % 6]; g.fillRect(x + 24, y + 24, fw - 48, fh - 48)
        g.fillStyle = '#ffffffc0'; g.beginPath(); g.arc(x + fw / 2, y + fh / 2, fw * 0.16, 0, 7); g.arc(x + fw / 2 - fw * 0.13, y + fh / 2 - fw * 0.15, fw * 0.06, 0, 7); g.arc(x + fw / 2 + fw * 0.13, y + fh / 2 - fw * 0.15, fw * 0.06, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + fw / 2, y + fh - 24, fw * 0.25, fw * 0.15, 0, Math.PI, 0); g.fill() }
    }); wall.wrapS = THREE.RepeatWrapping; wall.repeat.x = -1
    const room = new THREE.Mesh(new THREE.CylinderGeometry(24, 24, 20, 72, 1, true), new THREE.MeshBasicMaterial({ map: wall, side: THREE.BackSide, color: '#e8e8e8' })); room.position.y = 5; S.add(room)

    // 몸통: 배출구 자리를 비운 두 덩어리 + 바깥 판
    mesh(bx(o + HOLE.x, 4.9, o * 2), navy, (HOLE.x - o) / 2, -2.52, 0); mesh(bx(o - HOLE.x, 4.9, HOLE.z + o), navy, (HOLE.x + o) / 2, -2.52, (HOLE.z - o) / 2)
    mesh(bx(o - HOLE.x, 4.9, 0.3), navy, (HOLE.x + o) / 2, -2.52, o - 0.15); mesh(bx(0.3, 4.9, o - HOLE.z), navy, o - 0.15, -2.52, (o + HOLE.z) / 2)
    const black = new THREE.MeshBasicMaterial({ color: '#0b1222' }); mesh(bx(2.4, 0.05, 2.4), black, 2, -4.8, 2, false)
    for (const [w, d, x, z] of [[0.02, 2.05, HOLE.x + 0.012, 1.98], [2.05, 0.02, 1.98, HOLE.z + 0.012], [0.02, 2.05, HALF + 0.03, 1.98], [2.05, 0.02, 1.98, HALF + 0.03]]) mesh(bx(w, 4.7, d), black, x, -2.42, z, false)
    for (const d of [-1, 1]) for (const [y, h] of [[-0.42, 0.62], [-4.75, 0.5]]) { mesh(rb(o * 2 + 0.24, h, 0.16, 0.06), cream, 0, y, d * (o + 0.02)); mesh(rb(0.16, h, o * 2 + 0.24, 0.06), cream, d * (o + 0.02), y, 0) }
    // 렌즈와 사진 나오는 문
    const cyl = (r, h, m, z, r2 = r) => { const c = mesh(new THREE.CylinderGeometry(r2, r, h, 56), m, -0.95, -2.5, z); c.rotation.x = Math.PI / 2 }
    cyl(1.5, 0.3, cream, o + 0.15); cyl(1.32, 0.55, ink, o + 0.3); cyl(1.2, 0.1, coral, o + 0.56); cyl(1.1, 0.12, ink, o + 0.6); cyl(0.86, 0.14, std('#1c3a5e', { roughness: 0.05, metalness: 0.6 }), o + 0.62)
    const glint = new THREE.MeshBasicMaterial({ color: '#dff3ff', transparent: true, opacity: 0.75 }); for (const [x, y, r] of [[-1.25, -2.15, 0.2], [-0.62, -2.88, 0.09]]) mesh(new THREE.CircleGeometry(r, 24), glint, x, y, o + 0.7, false)
    mesh(rb(2.0, 1.7, 0.14), cream, 2.05, -2.9, o + 0.04); mesh(rb(1.7, 1.4, 0.16), ink, 2.05, -2.9, o + 0.07); mesh(rb(1.6, 0.5, 0.1, 0.05), coral, 2.05, -2.5, o + 0.16)

    // 바닥: 촬영용 배경지
    const paper = std('#f4d9a0', { roughness: 0.95 })
    mesh(bx(HOLE.x + HALF, 0.08, 6), paper, (HOLE.x - HALF) / 2, -0.04, 0); mesh(bx(HALF - HOLE.x, 0.08, HOLE.z + HALF), paper, (HOLE.x + HALF) / 2, -0.04, (HOLE.z - HALF) / 2)
    for (const d of [-1, 1]) { mesh(bx(o * 2, 0.16, o - HALF), cream, 0, 0.02, d * (o + HALF) / 2); mesh(bx(o - HALF, 0.16, HALF * 2), cream, d * (o + HALF) / 2, 0.02, 0) }
    // 배출구 칸막이: 둥근 코랄색 손잡이
    const glass = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.28, roughness: 0.05, depthWrite: false })
    mesh(bx(0.04, WALL_H - 0.05, HALF - HOLE.z), glass, HOLE.x - 0.035, WALL_H / 2, (HALF + HOLE.z) / 2, false); mesh(bx(HALF - HOLE.x, WALL_H - 0.05, 0.04), glass, (HALF + HOLE.x) / 2, WALL_H / 2, HOLE.z - 0.035, false)
    const rail = new THREE.CurvePath(), q = 0.22, v = (x, z) => new THREE.Vector3(x, WALL_H, z), cx = HOLE.x - 0.035, cz = HOLE.z - 0.035
    rail.add(new THREE.LineCurve3(v(cx, HALF), v(cx, cz + q))); rail.add(new THREE.QuadraticBezierCurve3(v(cx, cz + q), v(cx, cz), v(cx + q, cz))); rail.add(new THREE.LineCurve3(v(cx + q, cz), v(HALF, cz)))
    mesh(new THREE.TubeGeometry(rail, 60, 0.055, 10), coral, 0, 0, 0)

    // 뒷판: 손으로 그린 하늘 배경막
    const sky = cv(1024, 1200, (g, w, h) => {
      const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#5fa6d6'); l.addColorStop(0.7, '#bfe3ee'); l.addColorStop(1, '#fdf0cf'); g.fillStyle = l; g.fillRect(0, 0, w, h)
      g.globalAlpha = 0.07; g.fillStyle = '#fff'; for (let i = 0; i < 260; i++) { g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 60 + Math.random() * 120, 6 + Math.random() * 10, -0.15, 0, 7); g.fill() } g.globalAlpha = 1
      ;['#ff8a73', '#ffc561', '#fff0a3', '#9ed8a5', '#8fb8ea'].forEach((c, i) => { g.strokeStyle = c; g.lineWidth = 27; g.beginPath(); g.arc(w * 0.62, h * 0.8, 430 - i * 26, Math.PI, 0); g.stroke() })
      const cloud = (x, y, k) => { g.fillStyle = '#fffdf6'; g.beginPath(); for (const [a, b, r] of [[-90, 8, 42], [-40, -22, 58], [30, -30, 66], [90, 2, 48], [0, 14, 56]]) { g.moveTo((x + a * k) + r * k, y + b * k); g.arc(x + a * k, y + b * k, r * k, 0, 7) } g.fill() }
      cloud(210, 250, 1); cloud(800, 170, 0.75); cloud(520, 470, 0.6); cloud(150, 760, 0.9); cloud(900, 640, 0.9)
      g.fillStyle = '#8cc79a'; g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * 0.86); g.quadraticCurveTo(w * 0.25, h * 0.74, w * 0.55, h * 0.87); g.quadraticCurveTo(w * 0.8, h * 0.78, w, h * 0.85); g.lineTo(w, h); g.fill()
    })
    mesh(new THREE.PlaneGeometry(6, 7), new THREE.MeshStandardMaterial({ map: sky, emissive: '#fff', emissiveMap: sky, emissiveIntensity: 0.22, roughness: 0.9 }), 0, 3.5, -HALF, false)

    // 기둥·지붕
    this.posts = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => { const m = mesh(new THREE.CylinderGeometry(0.13, 0.13, 7.1, 20), std('#f3efe4', { transparent: true, roughness: 0.35 }), x * 3.18, 3.55, z * 3.18); m.userData = { x, z }; return m })
    mesh(rb(o * 2 + 0.3, 1.15, o * 2 + 0.3, 0.25), cream, 0, 7.6, 0, false)
    const film = cv(2048, 300, (g, w, h) => { g.fillStyle = '#14213d'; g.fillRect(0, 0, w, h); g.fillStyle = '#f3efe4'; for (let x = 14; x < w; x += 64) for (const y of [16, h - 46]) { g.beginPath(); g.roundRect(x, y, 36, 30, 8); g.fill() } g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 128px "Noto Sans KR", sans-serif'; g.fillText('인형 사진관', w / 2, h / 2 + 4); g.fillStyle = '#e8503a'; for (const d of [-1, 1]) { g.beginPath(); g.arc(w / 2 + d * 470, h / 2, 26, 0, 7); g.fill() } })
    for (let i = 0; i < 4; i++) { const m = mesh(new THREE.PlaneGeometry(6.3, 0.92), new THREE.MeshBasicMaterial({ map: film }), 0, 0, 0, false), a = i * Math.PI / 2; m.position.set(Math.sin(a) * 3.51, 7.6, Math.cos(a) * 3.51); m.rotation.y = a }
    mesh(rb(2.7, 0.9, 2.7, 0.2), navy, 0, 8.55, 0, false); mesh(rb(1.7, 0.5, 0.1, 0.05), std('#fff6d8', { emissive: '#fff0c0', emissiveIntensity: 0.6 }), 0, 8.6, 1.36, false)
    mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.3, 32), ink, -2.4, 8.3, 1.8, false); mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.3, 32), coral, -2.4, 8.5, 1.8, false)
    const steel = this.steel = std('#e4e2dc', { metalness: 0.75, roughness: 0.28 })
    for (const d of [-1, 1]) mesh(bx(0.12, 0.14, 6), steel, d * 2.85, 6.65, 0, false)
    this.beam = mesh(bx(5.8, 0.14, 0.2), steel, 0, 6.6, 0, false); this.cart = mesh(rb(0.8, 0.26, 0.7, 0.08), ink, 0, 6.5, 0, false)
  }

  // 렌즈 경통 모양 집게와 납작한 손가락 네 개
  initClaw() {
    const S = this.scene, g = this.hub = new THREE.Group(); S.add(g)
    const std = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.4, ...o }), cream = std('#f3efe4'), ink = std('#14213d'), coral = std('#e8503a', { roughness: 0.6 })
    const part = (r0, r1, h, mat, y) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 36), mat); m.position.y = y; m.castShadow = true; g.add(m) }
    part(0.2, 0.26, 0.14, cream, 0.58); part(0.3, 0.3, 0.3, ink, 0.38); part(0.335, 0.335, 0.07, coral, 0.24); part(0.4, 0.4, 0.22, cream, 0.1); part(0.34, 0.3, 0.1, ink, -0.05)
    for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832, m = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.2, 0.03), cream); m.position.set(Math.sin(a) * 0.305, 0.4, Math.cos(a) * 0.305); m.rotation.y = a; g.add(m) }
    this.cable = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 8), ink); S.add(this.cable)
    const blade = (w, l) => { const c = new RoundedBoxGeometry(w, l, 0.06, 3, 0.03); c.translate(0, -l / 2, 0); return c }
    this.fingers = [0, 1, 2, 3].map(i => {
      const arm = new THREE.Group(); arm.rotation.y = i * Math.PI / 2 + Math.PI / 4; g.add(arm)
      const up = new THREE.Mesh(blade(0.15, 0.87), cream), low = new THREE.Mesh(blade(0.12, 0.8), cream), pin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.19, 16), ink), pad = new THREE.Mesh(new RoundedBoxGeometry(0.17, 0.26, 0.1, 3, 0.045), coral)
      pin.rotation.z = Math.PI / 2; up.position.set(0, -0.02, 0.18); low.position.y = -0.85; pad.position.y = -0.72; low.add(pad, pin); up.add(low); arm.add(up)
      for (const m of [up, low, pad, pin]) m.castShadow = true
      return { up, low, a: arm.rotation.y }
    })
    // 조준 보조: 바닥 고리, 닿는 곳 고리, 수직 점선
    const line = (geo, op) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: op, depthTest: false, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.renderOrder = 5; S.add(m); return m }
    this.aimFloor = line(new THREE.RingGeometry(0.46, 0.52, 48), 0.35); this.aimHit = line(new THREE.RingGeometry(0.2, 0.28, 40), 0.95)
    this.aimLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, -1, 0)]), new THREE.LineDashedMaterial({ color: '#fff', transparent: true, opacity: 0.55, dashSize: 0.02, gapSize: 0.02 }))
    this.aimLine.computeLineDistances(); S.add(this.aimLine)
  }

  // ── 인형 ──
  spawn(item, x, y, z) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.random() * 0.9, 0.3 + (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 1.2))
    const body = this.w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y, z).setRotation(q).setLinearDamping(0.25).setAngularDamping(1.6).setCcdEnabled(true))
    for (const b of ballsOf(item.spec)) this.w.createCollider(RAPIER.ColliderDesc.ball(b.r).setTranslation(b.x, b.y, b.z).setFriction(0.75).setRestitution(0.05).setDensity(0.8).setCollisionGroups(G_DOLL), body)
    const mesh = buildPlush(item.spec, item.tex); this.scene.add(mesh)
    const d = { item, body, mesh }; this.dolls.push(d); return d
  }
  remove(d) { this.w.removeRigidBody(d.body); this.scene.remove(d.mesh); disposePlush(d.mesh); this.dolls.splice(this.dolls.indexOf(d), 1) }
  clear(x = HOME.x, z = HOME.z) {
    this.letGo(); this.freed = null; this.gotThisTurn = false; [...this.dolls].forEach(d => this.remove(d))
    Object.assign(this.claw, { x, y: REST_Y, z, vx: 0, vz: 0, open: 1 }); this.setPhase('aim')
    this.moveTips(true)
  }
  // 하던 판 저장·복원: 인형마다 종류, 위치, 기울기
  snapshot() {
    const r = v => +v.toFixed(4), aim = this.phase === 'aim'
    return { claw: aim ? [r(this.claw.x), r(this.claw.z)] : [HOME.x, HOME.z], dolls: this.dolls.map(d => { const p = d.body.translation(), q = d.body.rotation(); return [d.item.spec.id, r(p.x), r(p.y), r(p.z), r(q.x), r(q.y), r(q.z), r(q.w)] }) }
  }
  restore(run, itemOf) {
    this.clear(...run.claw)
    for (const [id, x, y, z, a, b, c, w] of run.dolls) { const it = itemOf(id); if (it) this.spawn(it, x, y, z).body.setRotation({ x: a, y: b, z: c, w }, true) }
    this.syncDolls()
  }
  fill(items) {
    this.clear()
    const lid = this.box(HOLE.x - 0.07, HOLE.x, 0, 12, HOLE.z, HALF), lid2 = this.box(HOLE.x - 0.07, HALF, 0, 12, HOLE.z - 0.07, HOLE.z)
    items.forEach((it, i) => {
      const back = i % 3 === 0
      this.spawn(it, back ? 2.3 - Math.random() * 1.2 : 0.2 - Math.random() * 2.5, 1 + i * 0.5, back ? -2.3 + Math.random() * 2.4 : -2.3 + Math.random() * 4.6)
    })
    for (const d of this.dolls) d.body.setAngularDamping(9)   // 얼굴이 앞을 본 채로 쌓이게
    for (let i = 0; i < 420; i++) this.w.step()
    this.w.removeCollider(lid, false); this.w.removeCollider(lid2, false)
    for (let i = 0; i < 90; i++) { this.w.step(); this.rescue(true) }
    for (const d of this.dolls) d.body.setAngularDamping(1.6)
    this.syncDolls()
  }
  // 채우는 도중 배출구로 굴러간 인형, 기계 밖으로 나간 인형을 되돌린다
  rescue(all) {
    for (const d of this.dolls) {
      const p = d.body.translation(), hole = p.x > HOLE.x && p.z > HOLE.z
      if (p.y < -0.4 && (all || !hole)) { d.body.setTranslation({ x: -1 - Math.random(), y: 3, z: -1 - Math.random() }, true); d.body.setLinvel({ x: 0, y: 0, z: 0 }, true) }
    }
  }
  balls(d) {
    const p = d.body.translation(), q = new THREE.Quaternion().copy(d.body.rotation())
    return ballsOf(d.item.spec).map(b => { const v = new THREE.Vector3(b.x, b.y, b.z).applyQuaternion(q).add(p); return { d, b, x: v.x, y: v.y, z: v.z } })
  }
  // 집게 축에서 max 안에 있는 공 중 가장 위에 있는 것
  under(max) {
    let best = null
    for (const d of this.dolls) for (const o of this.balls(d)) { o.dist = Math.hypot(o.x - this.claw.x, o.z - this.claw.z); if (o.y > -0.2 && o.dist < max && (!best || o.y - o.dist > best.y - best.dist)) best = o }
    return best
  }

  // ── 게임 진행 ──
  setPhase(p) { this.phase = p; this.pt = 0; if (p === 'aim') this.time = AIM_TIME; this.on.phase?.(p) }
  drop() { if (this.phase !== 'aim') return false; this.setPhase('down'); this.on.sfx('drop'); return true }
  grab() {
    let best = null
    for (const d of this.dolls) for (const o of this.balls(d)) {
      o.dist = Math.hypot(o.x - this.claw.x, o.z - this.claw.z)
      if (o.dist < 0.6 && Math.abs(o.y - (this.claw.y - REACH)) < 0.6 && (!best || o.dist < best.dist)) best = o
    }
    if (!best) return
    const { d, b } = best
    this.gripAt = { x: best.x - this.claw.x, y: best.y - this.claw.y, z: best.z - this.claw.z }
    this.grip.setTranslation(best, true)
    this.joint = this.w.createImpulseJoint(RAPIER.JointData.spherical({ x: 0, y: 0, z: 0 }, { x: b.x, y: b.y, z: b.z }), this.grip, d.body, true)
    d.body.setAngularDamping(3); this.groups(d, G_HELD); this.held = d
    this.slipAt = Math.random() < holdChance(best.dist) ? Infinity : 0.5 + Math.random() * 2.2; this.heldT = 0; this.on.sfx('grab')
  }
  groups(d, g) { for (let i = 0; i < d.body.numColliders(); i++) d.body.collider(i).setCollisionGroups(g) }
  letGo() {
    if (!this.held) return
    this.w.removeImpulseJoint(this.joint, true); this.held.body.setAngularDamping(1.6); this.freed = this.held; this.freedT = 0.6; this.held = this.joint = null
  }
  step() {
    const c = this.claw, ph = this.phase; this.pt += H
    const toward = (v, to, sp) => v + clamp(to - v, -sp * H, sp * H)
    if (ph === 'aim') {
      const l = Math.hypot(this.input.x, this.input.y), k = l > 1 ? 1 / l : 1, ix = this.input.x * k, iy = this.input.y * k, s = Math.sin(this.yaw), co = Math.cos(this.yaw), V = 2.3
      const f = 1 - Math.exp(-9 * H)
      c.vx += ((ix * co - iy * s) * V - c.vx) * f; c.vz += ((-ix * s - iy * co) * V - c.vz) * f
      c.x = clamp(c.x + c.vx * H, -LIMIT, LIMIT); c.z = clamp(c.z + c.vz * H, -LIMIT, LIMIT)
      const before = Math.ceil(this.time); this.time = Math.max(0, this.time - H)
      if (Math.ceil(this.time) !== before && this.time < 5 && this.time > 0) this.on.sfx('tick')
      if (this.time === 0) this.drop()
    } else {
      c.vx *= 0.85; c.vz *= 0.85
    }
    if (ph === 'down') {
      const overWall = c.x > HOLE.x - 0.35 && c.z > HOLE.z - 0.35, t = this.under(0.6)
      const stop = Math.max(overWall ? 2.5 : 1.6, t ? t.y + REACH : 0)
      c.y = Math.max(stop, c.y - 1.9 * H); if (c.y <= stop) this.setPhase('close')
    } else if (ph === 'close') {
      if (this.pt - H < 1e-6) this.grab()
      c.open = toward(c.open, this.held ? 0.34 : 0, 1.7); if (this.pt > 0.75) this.setPhase('up')
    } else if (ph === 'up') {
      c.y = toward(c.y, REST_Y, 1.8); if (c.y >= REST_Y) this.setPhase('carry')
    } else if (ph === 'carry') {
      const dx = HOME.x - c.x, dz = HOME.z - c.z, l = Math.hypot(dx, dz), m = Math.min(l, 2.1 * H)
      if (l > 0.01) { c.x += dx / l * m; c.z += dz / l * m } else if (this.pt > 0.3) { this.dropping = !!this.held; this.letGo(); this.setPhase('open') }
    } else if (ph === 'open') {
      c.open = toward(c.open, 1, 2.5); if (this.pt > (this.dropping ? 1.7 : 0.6)) { if (!this.gotThisTurn) this.on.miss(); this.gotThisTurn = false; this.setPhase('aim') }
    }
    if (this.held) {
      this.heldT += H; const g = this.gripAt, k = 1 - Math.exp(-7 * H)
      g.x -= g.x * k; g.z -= g.z * k; g.y += (-REACH - g.y) * k
      this.grip.setNextKinematicTranslation({ x: c.x + g.x, y: c.y + g.y, z: c.z + g.z })
      if (this.heldT > this.slipAt) { this.letGo(); this.on.sfx('slip') }
    } else if (ph === 'up' || ph === 'carry') c.open = toward(c.open, 0, 1.2)
    if (this.freed && (this.freedT -= H) <= 0) { if (this.dolls.includes(this.freed)) this.groups(this.freed, G_DOLL); this.freed = null }
    this.moveTips(); this.w.step()
    for (const d of [...this.dolls]) {
      const p = d.body.translation()
      if (p.y < -1.6 && p.x > HOLE.x - 0.3 && p.z > HOLE.z - 0.3) { if (d === this.freed) this.freed = null; const item = d.item; this.remove(d); this.gotThisTurn = this.phase !== 'aim'; this.on.get(item) }
    }
    this.rescue(false)
  }
  angles() { const o = this.claw.open; return [lerp(0.36, 0.86, o), lerp(-0.62, 0.08, o)] }
  moveTips(now) {
    const [a, b] = this.angles(), r = 0.18 + 0.85 * Math.sin(a) + 0.8 * Math.sin(b), y = this.claw.y - 0.02 - 0.85 * Math.cos(a) - 0.8 * Math.cos(b)
    this.tips.forEach((t, i) => { const q = this.fingers[i].a, p = { x: this.claw.x + Math.sin(q) * r, y, z: this.claw.z + Math.cos(q) * r }; now ? t.setTranslation(p, true) : t.setNextKinematicTranslation(p) })
  }

  // ── 화면 ──
  resize() { const w = innerWidth, h = innerHeight; this.r.setPixelRatio(Math.min(devicePixelRatio, 2)); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix() }
  syncDolls() { for (const d of this.dolls) { d.mesh.position.copy(d.body.translation()); d.mesh.quaternion.copy(d.body.rotation()) } }
  frame(dt, running) {
    if (running) { this.acc = Math.min(this.acc + dt, 0.1); while (this.acc >= H) { this.step(); this.acc -= H } }
    this.syncDolls(); this.t = (this.t || 0) + dt
    const c = this.claw, k = 1 - Math.exp(-8 * dt)
    this.yaw += (this.yawTo - this.yaw) * k; this.pitch += (this.pitchTo - this.pitch) * k; this.zoom += (this.zoomTo - this.zoom) * k
    this.hub.position.set(c.x, c.y, c.z); this.hub.rotation.set(-c.vz * 0.05, 0, c.vx * 0.05)
    const [a, b] = this.angles(); for (const f of this.fingers) { f.up.rotation.x = -a; f.low.rotation.x = a - b }
    this.beam.position.z = this.cart.position.z = c.z; this.cart.position.x = c.x
    const top = 6.45, len = top - c.y - 0.6; this.cable.scale.y = Math.max(0.05, len); this.cable.position.set(c.x, top - len / 2, c.z)
    const aim = this.guide && (this.phase === 'aim' || this.phase === 'down')
    this.aimFloor.visible = this.aimHit.visible = this.aimLine.visible = aim
    if (aim) {
      const hole = c.x > HOLE.x && c.z > HOLE.z, t = hole ? null : this.under(0.6), y = t ? t.y + t.b.r * 0.9 : 0.03
      const col = hole ? '#7f8aa0' : !t ? '#14213d' : t.dist < 0.2 ? '#12b76a' : t.dist < 0.42 ? '#ffb300' : '#e8503a'
      this.aimHit.position.set(c.x, y, c.z); this.aimFloor.position.set(c.x, 0.03, c.z); this.aimHit.material.color.set(col); this.aimLine.material.color.set(col); this.aimHit.scale.setScalar(1 + Math.sin(this.t * 6) * 0.08)
      this.aimLine.position.set(c.x, c.y - 0.1, c.z); this.aimLine.scale.y = Math.max(0.01, c.y - 0.1 - y)
    }
    // 카메라: 세로 화면이면 멀리서
    const base = Math.max(17, 13.4 / this.cam.aspect), dist = lerp(base, base * 0.6, this.zoom - 1)
    const ty = lerp(2.75, 1.6, this.zoom - 1), cp = Math.cos(this.pitch), sx = Math.sin(this.yaw), cz = Math.cos(this.yaw)
    this.cam.position.set(sx * cp * dist, ty + Math.sin(this.pitch) * dist, cz * cp * dist); this.cam.lookAt(0, ty, 0)
    for (const p of this.posts) { const near = p.userData.x * sx + p.userData.z * cz; p.material.opacity = near > 0.55 ? 0.22 : 1; p.castShadow = near <= 0.55; p.material.depthWrite = near <= 0.55 }
    this.r.render(this.scene, this.cam)
  }
}
