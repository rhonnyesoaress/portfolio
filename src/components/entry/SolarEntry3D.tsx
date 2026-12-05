import { useEffect, useRef, useState } from 'react'
import {
  AmbientLight, BackSide, BoxGeometry, BufferGeometry, Color, ConeGeometry, DirectionalLight, DoubleSide, Float32BufferAttribute, Group, LineBasicMaterial, LineLoop,
  IcosahedronGeometry, Mesh, MeshBasicMaterial, MeshToonMaterial, OctahedronGeometry, PerspectiveCamera, Points, PointsMaterial, Vector4, RingGeometry, Scene, Shape, ShapeGeometry,
  SphereGeometry, Vector3, WebGLRenderer,
  type BufferGeometry as Geo, type CanvasTexture, type Material, type Object3D, type Texture,
} from 'three'
import { useI18n } from '../../i18n'
import { INK, makeDotTexture, makePlanetTexture, makeRingTexture, makeToonGradient, type Kind } from './planetTextures'
import type { AstroId } from './shared'

type Spec = {
  id: AstroId; navKey: string; kind: Kind; r: number; a: number; ecc: number; omega: number; incl: [number, number]
  start: number; spin: number; tilt: number; ring?: boolean; moon?: boolean; hull: number
}
type Fade = { m: Material; base: number }
type Body = {
  spec: Spec; pivot: Group; floatG: Group; scaleG: Group; mesh: Mesh; hull: Mesh; px: number; py: number; pr: number; depth: number
  orbiters: { g: Group; speed: number }[]; fade: Fade[]; sc: number; fl: { amp: number; w: number; ph: number }; spinAxis: Vector3
  corona: Group | null; layers: { g: Object3D; speed: number }[]
}

// Unidades de mundo (spec v6 4.2.4). Sobre é o sol, no foco comum das elipses. Posições nas órbitas são fixas.
const SPECS: Spec[] = [
  { id: 'sobre', navKey: 'about', kind: 'sun', r: 2.19, a: 0, ecc: 0, omega: 0, incl: [0, 0], start: 0, spin: 0.06, tilt: 0.12, hull: 1.032 },
  { id: 'atuacao', navKey: 'roles', kind: 'crater', r: 0.98, a: 6.9, ecc: 0.05, omega: 0.5, incl: [0.06, -0.05], start: -2.99, spin: 0.34, tilt: 0.32, moon: true, hull: 1.048 },
  { id: 'experiencia', navKey: 'experience', kind: 'land', r: 1.17, a: 8.8, ecc: 0.12, omega: -0.3, incl: [-0.14, 0.12], start: -0.13, spin: 0.26, tilt: -0.25, hull: 1.048 },
  { id: 'projetos', navKey: 'projects', kind: 'bands', r: 1.52, a: 10.5, ecc: 0.1, omega: 0.15, incl: [0.06, -0.12], start: -2.29, spin: 0.2, tilt: 0.38, ring: true, hull: 1.04 },
  { id: 'competencias', navKey: 'skills', kind: 'circuit', r: 1.02, a: 12.4, ecc: 0.08, omega: 0.05, incl: [-0.12, -0.08], start: 1.80, spin: 0.3, tilt: 0.22, hull: 1.048 },
  { id: 'extensao', navKey: 'extension', kind: 'ice', r: 1.06, a: 14.2, ecc: 0.13, omega: -0.5, incl: [0.18, 0.06], start: -1.90, spin: 0.28, tilt: 0.18, hull: 1.048 },
  { id: 'contato', navKey: 'contact', kind: 'cloud', r: 0.98, a: 15.9, ecc: 0.1, omega: 0.35, incl: [-0.10, 0.15], start: -0.17, spin: 0.36, tilt: -0.42, hull: 1.048 },
]

const DOT_COLORS: [string, number][] = [['#2B3A67', 0.3], ['#F6F5F0', 0.25], ['#F5B700', 0.18], ['#F06A1D', 0.14], ['#12A38C', 0.13]]
const BIG_DOTS = ['#F5B700', '#F06A1D', '#12A38C', '#2B3A67']
const BAND_HALF = 0.13

const EL_MIN = (40 * Math.PI) / 180, EL_MAX = (75 * Math.PI) / 180
const DEF = { az: 0.35, el: 0.74 }
// eixo de rotação próprio de cada planeta: para os lados (Y), para cima (X) ou na diagonal
const SPIN_AXIS: Record<string, [number, number, number]> = {
  sobre: [0, 1, 0], atuacao: [1, 0, 0], experiencia: [0, 1, 0], projetos: [0.7, 1, 0], competencias: [1, 0.6, 0.4], extensao: [0, 0.5, 1], contato: [1, 1, 0],
}
const SPIN_SPEED = 1.8 // mais rápido que o giro original
const BAND = new Color('#FCFBF8'), EDGE = new Color('#FCFBF8') // órbitas sempre neutras; sem destaque ao selecionar
const DUR = 600 // ms, ease-out
const INTRO_CAM = 1200, INTRO_STEP = 60, INTRO_POP = 420, HOVER_SCALE = 1.08
const HOVER_MOTION = 0.3 // no hover a cena desacelera (não congela)
const PAR_AZ = 0.07, PAR_EL = 0.035 // paralaxe leve com o mouse (rad)
let introDone = false // a entrada roda uma vez por carregamento da página

type View = { tx: number; ty: number; tz: number; dist: number; shift: number }
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
// aproximação exponencial independente de fps (mesma ideia de MathUtils.damp)
const damp = (x: number, y: number, k: number, dt: number) => x + (y - x) * (1 - Math.exp(-k * dt))

export type SolarApi = { open: AstroId | null }

export default function SolarEntry3D({ stopped, reduced, open, onOpen, onReady, onFail }: {
  stopped: boolean; reduced: boolean; open: AstroId | null; onOpen: (id: AstroId) => void; onReady: () => void; onFail: () => void
}) {
  const { t } = useI18n()
  const nav = t.nav as Record<string, string>
  const hints = t.solar.hints as Record<AstroId, string>
  const boxRef = useRef<HTMLDivElement>(null)
  const tipRef = useRef<HTMLDivElement>(null)
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({})
  const [active, setActive] = useState<AstroId | null>(null)
  const [ready, setReady] = useState(false)
  const activeRef = useRef<AstroId | null>(null)
  const openRef = useRef<AstroId | null>(open)
  const stoppedRef = useRef(stopped)
  const reducedRef = useRef(reduced)
  const kickRef = useRef<() => void>(() => {})
  const focusRef = useRef<(instant: boolean) => void>(() => {})
  const cb = useRef({ onReady, onFail, onOpen }); cb.current = { onReady, onFail, onOpen }

  useEffect(() => { stoppedRef.current = stopped; kickRef.current() }, [stopped])
  useEffect(() => { reducedRef.current = reduced }, [reduced])
  useEffect(() => { activeRef.current = active; kickRef.current() }, [active])
  useEffect(() => { openRef.current = open; focusRef.current(reducedRef.current) }, [open])

  useEffect(() => {
    const box = boxRef.current!
    const canvas = document.createElement('canvas')
    canvas.setAttribute('aria-hidden', 'true'); canvas.className = 's3-canvas'
    box.prepend(canvas)
    let renderer: WebGLRenderer
    try {
      renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
    } catch {
      canvas.remove()
      cb.current.onFail()
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.75 : 2)) // celular: poupa GPU e bateria
    renderer.setClearColor(0x000000, 0)

    const scene = new Scene()
    const camera = new PerspectiveCamera(24, 1, 1, 400)
    const world = new Group(); scene.add(world)
    // iluminação calibrada p/ cel-shading (intensidades físicas do three ≈ π × valores da spec)
    scene.add(new AmbientLight(0xf6f5f0, 0.6))
    const sunLight = new DirectionalLight(0xfffcf2, 2.55); scene.add(sunLight, sunLight.target)

    const disposables: { dispose(): void }[] = []
    const track = <T extends { dispose(): void }>(o: T) => (disposables.push(o), o)
    const bodies: Body[] = []
    const samples: Vector3[] = []
    const pivots: Record<string, { pivot: Group; orbit: Group | null; band: MeshBasicMaterial | null; edge: LineBasicMaterial | null }> = {}
    const sphere = track(new SphereGeometry(1, 96, 64)) // contorno redondo mesmo com o planeta em close
    const gradPlanet = track(makeToonGradient([145, 212, 255])), gradSun = track(makeToonGradient([218, 255]))
    const mkHull = () => track(new MeshBasicMaterial({ color: INK, side: BackSide, transparent: true }))
    const coneGeo = track(new ConeGeometry(0.14, 0.34, 7))
    const crystalGeo = track(new OctahedronGeometry(0.1)); crystalGeo.scale(0.75, 2.4, 0.75)
    const unitUp = new Vector3(0, 1, 0)
    const starGeo = (n: number, R: number, ri: number): Geo => {
      const sh = new Shape()
      for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n, rad = i % 2 ? ri : R; i ? sh.lineTo(Math.cos(a) * rad, Math.sin(a) * rad) : sh.moveTo(Math.cos(a) * rad, Math.sin(a) * rad) }
      sh.closePath(); return track(new ShapeGeometry(sh))
    }
    // posição na esfera unitária a partir de pixels da textura equirretangular 1024x512
    const uvDir = (px: number, py: number) => { const ph = (px / 1024) * Math.PI * 2, th = (py / 512) * Math.PI; return new Vector3(-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th)) }
    // elemento com contorno (inverted hull) fincado na superfície da esfera unitária
    const stick = (parent: Object3D, geo: Geo, h: number, mat: Material, hm: Material, dir: Vector3, sc: number) => {
      const g = new Group(); g.position.copy(dir).multiplyScalar(1 + (h * sc) / 2 - 0.04); g.quaternion.setFromUnitVectors(unitUp, dir); g.scale.setScalar(sc)
      const hu = new Mesh(geo, hm); hu.scale.setScalar(1.24)
      g.add(new Mesh(geo, mat), hu); parent.add(g)
    }
    const boxPart = (w: number, h: number, d: number, mat: Material, hm: Material, x = 0) => {
      const g = new Group(), t = 0.03
      g.add(new Mesh(track(new BoxGeometry(w, h, d)), mat), new Mesh(track(new BoxGeometry(w + t * 2, h + t * 2, d + t * 2)), hm)); g.position.x = x
      return g
    }
    let ringTex: CanvasTexture | null = null
    let disposed = false
    let W = 0, H = 0, fitDist = 60

    // --- órbitas: faixas largas translúcidas (fita elíptica plana + 2 bordas) e posições fixas ---
    for (const spec of SPECS) {
      const pivot = new Group()
      if (spec.a > 0) {
        const orbit = new Group(); orbit.rotation.set(spec.incl[0], spec.omega, spec.incl[1], 'YXZ')
        const b = spec.a * Math.sqrt(1 - spec.ecc * spec.ecc), c = spec.a * spec.ecc
        const N = 180, strip: number[] = [], inner: number[] = [], outer: number[] = [], idx: number[] = []
        for (let i = 0; i < N; i++) {
          const th = (i / N) * Math.PI * 2
          const px = Math.cos(th) * spec.a - c, pz = Math.sin(th) * b
          const nx = b * Math.cos(th), nz = spec.a * Math.sin(th), nl = Math.hypot(nx, nz)
          const ix = px - (nx / nl) * BAND_HALF, iz = pz - (nz / nl) * BAND_HALF, ox = px + (nx / nl) * BAND_HALF, oz = pz + (nz / nl) * BAND_HALF
          strip.push(ix, 0, iz, ox, 0, oz); inner.push(ix, 0, iz); outer.push(ox, 0, oz)
          const j = (i + 1) % N
          idx.push(i * 2, i * 2 + 1, j * 2, i * 2 + 1, j * 2 + 1, j * 2)
        }
        const g = track(new BufferGeometry()); g.setAttribute('position', new Float32BufferAttribute(strip, 3)); g.setIndex(idx)
        const band = track(new MeshBasicMaterial({ color: BAND, transparent: true, opacity: 0.34, side: DoubleSide, depthWrite: false }))
        const ribbon = new Mesh(g, band); ribbon.renderOrder = -2
        const edge = track(new LineBasicMaterial({ color: EDGE, transparent: true, opacity: 0.62, depthWrite: false }))
        const loop = (pts: number[]) => { const lg = track(new BufferGeometry()); lg.setAttribute('position', new Float32BufferAttribute(pts, 3)); const l = new LineLoop(lg, edge); l.renderOrder = -1; return l }
        orbit.add(ribbon, loop(inner), loop(outer), pivot); world.add(orbit)
        pivot.position.set(Math.cos(spec.start) * spec.a - c, 0, Math.sin(spec.start) * b)
        orbit.updateMatrixWorld(true)
        for (let i = 0; i < N; i += 4) samples.push(new Vector3(outer[i * 3], 0, outer[i * 3 + 2]).applyMatrix4(orbit.matrixWorld))
        pivots[spec.id] = { pivot, orbit, band, edge }
      } else {
        world.add(pivot)
        pivots[spec.id] = { pivot, orbit: null, band: null, edge: null }
      }
    }

    // retângulos (em px do framebuffer, origem embaixo) de [data-dot-mask] onde pontinhos não aparecem
    const dotMask = { value: Array.from({ length: 4 }, () => new Vector4(0, 0, 0, 0)) }
    const updateMask = () => {
      const br = box.getBoundingClientRect(), pr = renderer.getPixelRatio(), pad = 28
      const els = (box.closest('.scene') ?? document).querySelectorAll<HTMLElement>('[data-dot-mask]')
      dotMask.value.forEach((v, i) => {
        const el = els[i]
        if (!el) { v.set(0, 0, 0, 0); return }
        const r = el.getBoundingClientRect()
        v.set((r.left - br.left - pad) * pr, (br.bottom - r.bottom - pad) * pr, (r.right - br.left + pad) * pr, (br.bottom - r.top + pad) * pr)
      })
    }

    // --- ~440 pontinhos 3D chapados (3 tamanhos, 5 cores da paleta, sem glow); PRNG fixo p/ não piscar ---
    {
      let sd = 90210
      const rnd = () => { sd = (sd + 0x6d2b79f5) >>> 0; let t = sd; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
      const dotTex = track(makeDotTexture())
      const groups = [{ size: 1.7, n: 260 }, { size: 3.3, n: 130 }, { size: 6.2, n: 48 }]
      let k = 0
      for (const gr of groups) {
        const pos: number[] = [], col: number[] = []
        for (let i = 0; i < gr.n; i++, k++) {
          const rr = 50 + rnd() * 30, u = rnd() * 2 - 1, ph = rnd() * Math.PI * 2, s2 = Math.sqrt(1 - u * u)
          pos.push(rr * s2 * Math.cos(ph), rr * u * 0.8, rr * s2 * Math.sin(ph))
          let q = (k % 100) / 100, c = DOT_COLORS[0]
          for (const d of DOT_COLORS) { c = d; if ((q -= d[1]) < 0) break }
          const cc = new Color(gr.size > 6 ? BIG_DOTS[i % BIG_DOTS.length] : c[0]); col.push(cc.r, cc.g, cc.b)
        }
        const g = track(new BufferGeometry()); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('color', new Float32BufferAttribute(col, 3))
        const mat = track(new PointsMaterial({ map: dotTex, vertexColors: true, size: gr.size, sizeAttenuation: true, alphaTest: 0.5, transparent: false, fog: false, toneMapped: false }))
        // sem luz/toon (PointsMaterial é unlit); fragmentos dentro dos retângulos de texto (px de tela) são descartados
        mat.onBeforeCompile = sh => {
          sh.uniforms.uMask = dotMask
          sh.fragmentShader = 'uniform vec4 uMask[4];\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n  for (int i = 0; i < 4; i++) { vec4 m = uMask[i]; if (gl_FragCoord.x > m.x && gl_FragCoord.x < m.z && gl_FragCoord.y > m.y && gl_FragCoord.y < m.w) discard; }')
        }
        scene.add(new Points(g, mat))
      }
    }

    // --- meteoritos: pedrinhas low-poly com contorno cartoon, espalhadas entre e além das órbitas, girando devagar ---
    const meteors: { g: Group; ax: Vector3; w: number }[] = []
    {
      let sd = 4242
      const rnd = () => { sd = (sd + 0x6d2b79f5) >>> 0; let t = sd; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
      const ROCK = ['#B9A58C', '#8C7B6B', '#D7C7AE', '#6E6258', '#C98B5A']
      const rockGeo = (seed: number) => {
        const geo = new IcosahedronGeometry(1, 1), pos = geo.getAttribute('position'), v = new Vector3()
        const n = (x: number, y: number, z: number) => Math.sin(x * 3.1 + seed) * Math.cos(y * 2.7 - seed) + Math.sin(z * 3.7 + seed * 1.3) // relevo irregular, mas contínuo
        for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); v.multiplyScalar(1 + 0.22 * n(v.x, v.y, v.z)); v.y *= 0.78; pos.setXYZ(i, v.x, v.y, v.z) }
        geo.computeVertexNormals(); return track(geo)
      }
      const hullMat = mkHull()
      for (let i = 0; i < 26; i++) {
        const geo = rockGeo(i * 1.7 + 0.3), sz = 0.16 + rnd() * 0.32
        const g = new Group()
        g.add(new Mesh(geo, track(new MeshToonMaterial({ color: ROCK[i % ROCK.length], gradientMap: gradPlanet }))))
        const h = new Mesh(geo, hullMat); h.scale.setScalar(1.12); g.add(h)
        // anel entre as órbitas (raio 5–20) ou um pouco além; altura variada para dar profundidade
        // longe dos planetas: cinturão além da última órbita (raio 20–28) ou, por dentro, bem acima/abaixo do plano das órbitas
        const outer = i % 3 !== 2, r = outer ? 20 + rnd() * 8 : 8 + rnd() * 9, a = rnd() * Math.PI * 2
        const y = outer ? (rnd() - 0.5) * 5 : (rnd() < 0.5 ? -1 : 1) * (4.5 + rnd() * 2)
        g.position.set(Math.cos(a) * r, y, Math.sin(a) * r)
        g.scale.setScalar(sz); g.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6)
        scene.add(g)
        meteors.push({ g, ax: new Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), w: 0.25 + rnd() * 0.6 })
      }
    }

    // --- câmera: azimute livre, elevação limitada; vista (alvo, distância, deslocamento p/ painel) animável ---
    const ang = { az: DEF.az, el: DEF.el }
    const tgt = { az: DEF.az, el: DEF.el } // arrasto/inércia movem o alvo; a câmera segue suavizada
    const vel = { az: 0, el: 0 }
    const par = { x: 0, y: 0, tx: 0, ty: 0 } // paralaxe do mouse: atual e alvo (-1..1)
    let cur: View = { tx: 0, ty: 0, tz: 0, dist: fitDist, shift: 0 }
    let from: View = cur, to: View = cur, t0 = 0, animating = false, curDur = DUR
    const v3 = new Vector3(), right = new Vector3(), wp = new Vector3(), off = new Vector3()

    function placeCamera(withPar = true) {
      const az = ang.az + (withPar ? par.x * PAR_AZ : 0), el = clamp(ang.el + (withPar ? par.y * PAR_EL : 0), EL_MIN, EL_MAX), d = cur.dist
      camera.position.set(cur.tx + d * Math.cos(el) * Math.sin(az), cur.ty + d * Math.sin(el), cur.tz + d * Math.cos(el) * Math.cos(az))
      camera.lookAt(cur.tx, cur.ty, cur.tz)
      camera.setViewOffset(W, H, cur.shift, 0, W, H)
      camera.updateProjectionMatrix(); camera.updateMatrixWorld()
      off.set(-0.55, 0.75, 0.6).normalize().applyQuaternion(camera.quaternion)
      sunLight.position.set(cur.tx, cur.ty, cur.tz).addScaledVector(off, 30)
      sunLight.target.position.set(cur.tx, cur.ty, cur.tz)
    }

    // tela em pé (celular): câmera mais alta, órbitas mais redondas ocupando a altura
    const portrait = () => H > W * 1.1
    const defEl = () => (portrait() ? 1.25 : DEF.el)
    let elInit = false
    // tamanho dos corpos: maiores em tela em pé, para dar para tocar (as órbitas não mudam)
    let bodyK = 1
    const applyBodyK = () => { bodyK = portrait() && W < 768 ? 1.45 : 1; for (const k in pivots) if (k !== 'sobre' || bodyK) pivots[k].pivot.scale.setScalar(bodyK) }
    function overview(): View { return { tx: 0, ty: 0, tz: 0, dist: fitDist, shift: 0 } }
    function focusView(id: AstroId): View | null {
      const b = bodies.find(x => x.spec.id === id)
      if (!b) return null
      b.pivot.getWorldPosition(wp)
      const r = b.spec.r * bodyK
      const ext = b.spec.ring ? r * 2.1 : b.spec.kind === 'sun' ? r * 1.5 : r * 1.2
      const frac = Math.min(0.5, 720 / Math.max(W, 1)) // painel: largura min(50%, 720px)
      return { tx: wp.x, ty: wp.y, tz: wp.z, dist: ext / 0.095, shift: W < 768 ? 0 : (frac * W) / 2 }
    }
    function goTo(v: View, instant: boolean, dur = DUR) {
      curDur = dur
      if (instant) { cur = v; animating = false } else { from = { ...cur }; to = v; t0 = performance.now(); animating = true }
      kick()
    }
    focusRef.current = (instant: boolean) => {
      const id = openRef.current
      const v = (id && focusView(id)) || overview()
      goTo(v, instant)
    }

    // distância da câmera para a cena inteira caber na vista padrão
    function fit() {
      if (!W || !H) return
      const padX = Math.max(28, W * 0.04), padY = H < 500 ? H * 0.17 : Math.max(40, H * 0.1) // tela baixa (celular deitado): folga p/ título e rodapé
      let d = 60
      const sv = { ...cur }
      for (let k = 0; k < 6; k++) {
        cur = { tx: 0, ty: 0, tz: 0, dist: d, shift: 0 }
        const sa = { ...ang }; ang.az = DEF.az; ang.el = defEl()
        placeCamera(false)
        let mx = 1, my = 1
        for (const p of samples) {
          v3.copy(p).project(camera)
          mx = Math.max(mx, Math.abs(v3.x) * W / 2); my = Math.max(my, Math.abs(v3.y) * H / 2)
        }
        ang.az = sa.az; ang.el = sa.el
        d /= Math.min((W / 2 - padX) / mx, (H / 2 - padY) / my)
      }
      fitDist = d
      cur = sv
      if (!openRef.current) cur = { ...overview() }
      else { const v = focusView(openRef.current); if (v) cur = v }
      animating = false
    }

    // --- corpos (MeshToonMaterial + contorno inverted hull), texturas cartoon e rótulos ---
    const intro = !introDone && !reducedRef.current && !openRef.current
    let introT0 = -1
    function fadeBody(bd: Body, k: number) {
      for (const f of bd.fade) f.m.opacity = f.base * k
      bd.floatG.scale.setScalar(0.95 + 0.05 * k)
    }
    function endIntro() { introT0 = -1; for (const bd of bodies) fadeBody(bd, 1) }
    function startIntro() {
      introDone = true; introT0 = performance.now()
      cur = { ...overview(), dist: fitDist * 1.5 }
      goTo(overview(), false, INTRO_CAM)
    }
    const build = async () => {
      for (const spec of SPECS) {
        await new Promise(r => setTimeout(r, 0))
        if (disposed) return
        const map = makePlanetTexture(spec.kind); track(map)
        const sun = spec.kind === 'sun'
        const mat = track(new MeshToonMaterial({
          map, gradientMap: sun ? gradSun : gradPlanet, transparent: true,
          ...(sun ? { emissive: new Color('#F5B700'), emissiveIntensity: 0.22 } : {}),
        }))
        const hm = mkHull()
        const toon = (c: string) => track(new MeshToonMaterial({ color: c, gradientMap: gradPlanet, transparent: true }))
        const mesh = new Mesh(sphere, mat); mesh.scale.setScalar(spec.r)
        const hull = new Mesh(sphere, hm); hull.scale.setScalar(spec.r * spec.hull)
        const tilt = new Group(); tilt.rotation.z = spec.tilt; tilt.add(mesh, hull)
        const scaleG = new Group(), floatG = new Group(); scaleG.add(tilt); floatG.add(scaleG)
        const orbiters: Body['orbiters'] = []
        let corona: Group | null = null
        const layers: Body['layers'] = []
        if (spec.ring) {
          ringTex = makeRingTexture(); track(ringTex)
          const mkRing = (inner: number, outer: number, t: CanvasTexture) => {
            const rg = track(new RingGeometry(inner, outer, 96, 1))
            const pos = rg.attributes.position, uv = rg.attributes.uv, v = new Vector3()
            for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); uv.setXY(i, (v.length() - inner) / (outer - inner), 0.5) }
            const ring = new Mesh(rg, track(new MeshBasicMaterial({ map: t, side: DoubleSide, transparent: true })))
            ring.rotation.x = -Math.PI / 2; ring.scale.setScalar(spec.r); tilt.add(ring)
          }
          mkRing(1.58, 2.28, ringTex)
          const thin = makeRingTexture([[0, 1, '#F5B700']], [0, 1], 70); track(thin) // segundo anel, fino
          mkRing(2.44, 2.68, thin)
        }
        if (spec.id === 'experiencia') { // montanhas: cones sobre os continentes
          const mm = toon('#C94E0F')
          for (const [px, py, sc] of [[150, 185, 1], [205, 205, 0.75], [175, 150, 0.6], [410, 290, 1], [470, 320, 0.7], [390, 330, 0.6], [680, 170, 0.95], [720, 200, 0.65], [895, 330, 0.8], [560, 90, 0.6]])
            stick(mesh, coneGeo, 0.34, mm, hm, uvDir(px, py), sc)
        }
        if (spec.kind === 'ice') { // cristais sobre as calotas e nas placas
          const c1 = toon('#DCEBFF'), c2 = toon('#8FB7F0')
          const pts: [number, number, number][] = [[100, 60, 1], [300, 70, 0.8], [520, 55, 1], [760, 75, 0.85], [930, 60, 0.7], [200, 460, 0.9], [480, 455, 1], [820, 465, 0.8], [400, 250, 0.7], [650, 300, 0.8]]
          pts.forEach(([px, py, sc], k) => stick(mesh, crystalGeo, 0.48, k % 3 ? c1 : c2, hm, uvDir(px, py), sc))
        }
        if (sun) { // coroa de raios cartoon, billboard atrás do sol, duas camadas girando em sentidos opostos
          corona = new Group()
          const layer = (n: number, R: number, ri: number, fill: string, z: number, order: number, speed: number, off: number) => {
            const lg = new Group(); lg.rotation.z = off; lg.position.z = z
            const geo = starGeo(n, R * spec.r, ri * spec.r)
            const o = new Mesh(geo, hm), f = new Mesh(geo, track(new MeshBasicMaterial({ color: fill, transparent: true })))
            o.scale.setScalar(1.09); o.position.z = -0.01; o.renderOrder = order; f.renderOrder = order + 1
            lg.add(o, f); corona!.add(lg); layers.push({ g: lg, speed })
          }
          layer(12, 1.12, 0.97, '#F06A1D', -0.06, -9, -0.07, Math.PI / 12)
          layer(12, 1.28, 1.0, '#FFE169', -0.03, -7, 0.09, 0)
          floatG.add(corona)
        }
        const { pivot } = pivots[spec.id]
        pivot.add(floatG)
        const addOrbit = (rad: number, tiltX: number, speed: number, phase: number, build: (g: Group) => void) => {
          const g = new Group(); g.rotation.x = tiltX; const arm = new Group(); arm.rotation.y = phase; g.add(arm); floatG.add(g)
          const pts: number[] = []
          for (let i = 0; i < 64; i++) pts.push(Math.cos((i / 64) * 6.2832) * rad, 0, Math.sin((i / 64) * 6.2832) * rad)
          const lg = track(new BufferGeometry()); lg.setAttribute('position', new Float32BufferAttribute(pts, 3))
          g.add(new LineLoop(lg, track(new LineBasicMaterial({ color: INK, transparent: true, opacity: 0.55 }))))
          build(arm); orbiters.push({ g: arm, speed })
        }
        const moonAt = (arm: Group, rad: number, mr: number, col: string) => {
          const m = new Mesh(sphere, toon(col)); m.scale.setScalar(mr); m.position.x = rad
          const mh = new Mesh(sphere, hm); mh.scale.setScalar(mr * 1.11); mh.position.x = rad; arm.add(m, mh)
        }
        if (spec.moon) {
          addOrbit(spec.r * 1.8, 0.35, 0.9, 0, a => moonAt(a, spec.r * 1.8, 0.24, '#12A38C'))
          addOrbit(spec.r * 2.35, -0.5, 0.55, 2.4, a => moonAt(a, spec.r * 2.35, 0.14, '#F5B700')) // segunda lua, menor
        }
        if (spec.id === 'contato') { // satélite artificial: corpo + 2 painéis
          const ro = spec.r * 1.9
          addOrbit(ro, 0.5, 0.7, 0.8, a => {
            const sat = new Group(), body = toon('#F6F5F0'), pan = toon('#F5B700')
            sat.add(boxPart(0.3, 0.3, 0.3, body, hm), boxPart(0.56, 0.05, 0.26, pan, hm, 0.5), boxPart(0.56, 0.05, 0.26, pan, hm, -0.5))
            sat.position.x = ro; sat.rotation.y = 0.5; a.add(sat)
          })
        }
        const fade: Fade[] = []
        { const seen = new Set<Material>(); floatG.traverse(o => { const m = (o as Mesh).material as Material | undefined; if (m && !seen.has(m)) { seen.add(m); m.transparent = true; fade.push({ m, base: m.opacity }) } }) }
        const bd: Body = { spec, pivot, floatG, scaleG, mesh, hull, px: 0, py: 0, pr: 0, depth: 0, orbiters, fade, sc: 1, corona, layers,
          fl: { amp: sun ? 0 : 0.13, w: 0.7 + (bodies.length % 3) * 0.17, ph: bodies.length * 1.9 }, spinAxis: new Vector3(...(SPIN_AXIS[spec.id] ?? [0, 1, 0])).normalize() }
        bodies.push(bd)
        if (intro) fadeBody(bd, 0)
        placeCamera(); draw()
        if (openRef.current === spec.id) focusRef.current(true)
      }
      if (disposed) return
      setReady(true); cb.current.onReady()
      if (intro) startIntro(); else focusRef.current(true)
    }

    const lastSize: Record<string, string> = {}
    function layout() {
      const tip = tipRef.current, tw = tip ? tip.offsetWidth : 0 // leitura antes das escritas: sem reflow forçado
      right.setFromMatrixColumn(camera.matrixWorld, 0)
      for (const bd of bodies) {
        bd.mesh.getWorldPosition(wp)
        v3.copy(wp).project(camera)
        bd.px = (v3.x * 0.5 + 0.5) * W; bd.py = (-v3.y * 0.5 + 0.5) * H; bd.depth = v3.z
        v3.copy(wp).addScaledVector(right, bd.spec.r * bodyK).project(camera)
        bd.pr = Math.abs((v3.x * 0.5 + 0.5) * W - bd.px)
        const el = linkRefs.current[bd.spec.id]
        if (el) {
          const size = Math.max(44, bd.pr * 2) // área de toque mínima de 44 px
          const sz = `${size.toFixed(1)}px`
          if (lastSize[bd.spec.id] !== sz) { lastSize[bd.spec.id] = sz; el.style.width = el.style.height = sz }
          el.style.setProperty('--lift', bd.spec.ring ? `${(bd.pr * 0.75).toFixed(1)}px` : bd.spec.id === 'atuacao' || bd.spec.id === 'extensao' || bd.spec.id === 'competencias' ? `${(bd.pr * 0.45).toFixed(1)}px` : bd.spec.id === 'experiencia' ? `${(bd.pr * 0.25).toFixed(1)}px` : bd.spec.id === 'contato' ? `${(bd.pr * 0.85).toFixed(1)}px` : bd.corona ? `${(bd.pr * 0.4).toFixed(1)}px` : '0px')
          el.style.transform = `translate3d(${(bd.px - size / 2).toFixed(1)}px,${(bd.py - size / 2).toFixed(1)}px,0)`
          el.style.zIndex = String(Math.round(1000 - bd.depth * 500) + (bd.spec.id === activeRef.current ? 2000 : 0))
        }
      }
      const act = bodies.find(b => b.spec.id === activeRef.current)
      if (tip) {
        if (act && !openRef.current) {
          const x = clamp(act.px, tw / 2 + 4, W - tw / 2 - 4)
          let y = act.py + Math.max(act.pr, 20) * (act.spec.ring ? 1.3 : 1) + 40
          if (y + 36 > H) y = act.py - act.pr - 46
          tip.style.transform = `translate3d(${(x - tw / 2).toFixed(1)}px,${y.toFixed(1)}px,0)`
          tip.style.opacity = '1'
        } else tip.style.opacity = '0'
      }
    }

    function draw() {
      if (!W || !H) return
      placeCamera()
      const hl = activeRef.current ?? openRef.current
      for (const bd of bodies) if (bd.corona) { bd.corona.quaternion.copy(camera.quaternion); bd.corona.position.set(0, 0, -0.9).applyQuaternion(camera.quaternion) }
      for (const bd of bodies) bd.hull.scale.setScalar(bd.spec.r * (bd.spec.hull + (bd.spec.id === hl ? 0.018 : 0)))
      renderer.render(scene, camera)
      layout()
    }

    // --- laço de animação: só roda enquanto há giro, inércia ou transição ---
    let raf = 0, last = 0, visible = true
    const spinning = () => !stoppedRef.current && visible && !document.hidden && bodies.length > 0
    // velocidade da cena (0..1): desacelera no hover e ao pausar, acelera de volta; nunca muda de golpe
    let motion = 0
    const wantMotion = () => (spinning() ? (activeRef.current === null ? 1 : HOVER_MOTION) : 0)
    const target = (bd: Body) => (bd.spec.id === activeRef.current && !reducedRef.current ? HOVER_SCALE : 1)
    const parOn = () => !reducedRef.current && !openRef.current && !dragging
    const busy = () => animating || introT0 >= 0 || Math.abs(vel.az) > 0.01 || Math.abs(vel.el) > 0.01 || dragging
      || Math.abs(ang.az - tgt.az) > 1e-4 || Math.abs(ang.el - tgt.el) > 1e-4
      || Math.abs(par.x - (parOn() ? par.tx : 0)) > 1e-3 || Math.abs(par.y - (parOn() ? par.ty : 0)) > 1e-3
      || bodies.some(b => Math.abs(b.sc - target(b)) > 0.0005)
    let clock = 0
    const frame = (now: number) => {
      raf = 0
      const dt = Math.min((now - last) / 1000, 0.1); last = now
      const want = wantMotion()
      motion = reducedRef.current || Math.abs(want - motion) < 0.002 ? want : damp(motion, want, 3.2, dt)
      if (motion > 0) {
        const k = dt * motion
        clock += k
        for (const bd of bodies) {
          bd.mesh.rotateOnAxis(bd.spinAxis, bd.spec.spin * SPIN_SPEED * k)
          for (const o of bd.orbiters) o.g.rotation.y += o.speed * k
          for (const l of bd.layers) l.g.rotation.z += l.speed * k
          if (bd.fl.amp) bd.floatG.position.y = bd.fl.amp * Math.sin(clock * bd.fl.w + bd.fl.ph)
        }
      }
      for (const mt of meteors) mt.g.rotateOnAxis(mt.ax, mt.w * dt * motion) // meteoritos giram junto com a rotação da cena
      for (const bd of bodies) { // hover: cresce ~8% em ease-out (~180ms)
        const tg = target(bd)
        bd.sc = reducedRef.current || Math.abs(tg - bd.sc) < 0.0005 ? tg : bd.sc + (tg - bd.sc) * (1 - Math.exp(-dt * 16))
        bd.scaleG.scale.setScalar(bd.sc)
      }
      if (introT0 >= 0) { // entrada: planetas surgem em sequência a partir do sol
        const el = now - introT0
        bodies.forEach((bd, i) => { const k = clamp((el - i * INTRO_STEP) / INTRO_POP, 0, 1); fadeBody(bd, 1 - (1 - k) ** 3) })
        if (el > (bodies.length - 1) * INTRO_STEP + INTRO_POP) endIntro()
      }
      if (animating) {
        const k = clamp((now - t0) / curDur, 0, 1), e = 1 - (1 - k) ** 3
        cur = {
          tx: from.tx + (to.tx - from.tx) * e, ty: from.ty + (to.ty - from.ty) * e, tz: from.tz + (to.tz - from.tz) * e,
          dist: from.dist + (to.dist - from.dist) * e, shift: from.shift + (to.shift - from.shift) * e,
        }
        if (k >= 1) { cur = to; animating = false }
      }
      if (!dragging && (vel.az || vel.el)) { // inércia: desliza e perde velocidade aos poucos
        tgt.az += vel.az * dt; tgt.el = clamp(tgt.el + vel.el * dt, EL_MIN, EL_MAX)
        const f = Math.exp(-dt * 3.2)
        vel.az *= f; vel.el *= f
        if (Math.abs(vel.az) < 0.01) vel.az = 0
        if (Math.abs(vel.el) < 0.01) vel.el = 0
      }
      if (reducedRef.current) { ang.az = tgt.az; ang.el = tgt.el }
      else { ang.az = damp(ang.az, tgt.az, 14, dt); ang.el = damp(ang.el, tgt.el, 14, dt) }
      { const on = parOn(), tx = on ? par.tx : 0, ty = on ? par.ty : 0
        par.x = damp(par.x, tx, 3.5, dt); par.y = damp(par.y, ty, 3.5, dt) }
      draw()
      if (motion > 0 || wantMotion() > 0 || busy()) raf = requestAnimationFrame(frame)
    }
    const kick = () => { if (!raf && !disposed) { last = performance.now(); raf = requestAnimationFrame(frame) } }
    kickRef.current = kick

    // --- arrastar para girar; clique (sem arrasto) abre o planeta sob o ponteiro ---
    let dragging = false, moved = false, sx = 0, sy = 0, lx = 0, ly = 0, lt = 0, pid = -1
    const hit = (x: number, y: number): AstroId | null => {
      let best: Body | null = null
      for (const bd of bodies) {
        const rad = Math.max(bd.pr * (bd.spec.ring ? 1.9 : 1.08), 22) // diâmetro mínimo de 44 px para o toque
        const lr = linkRefs.current[bd.spec.id]?.firstElementChild?.getBoundingClientRect(), br = box.getBoundingClientRect()
        const inLabel = !!lr && x >= lr.left - br.left - 4 && x <= lr.right - br.left + 4 && y >= lr.top - br.top - 4 && y <= lr.bottom - br.top + 4
        if ((inLabel || Math.hypot(bd.px - x, bd.py - y) <= rad) && (!best || bd.depth < best.depth)) best = bd
      }
      return best ? best.spec.id : null
    }
    const local = (e: PointerEvent) => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const }
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return
      dragging = true; moved = false; pid = e.pointerId; sx = lx = e.clientX; sy = ly = e.clientY; lt = performance.now()
      vel.az = vel.el = 0; tgt.az = ang.az; tgt.el = ang.el
    }
    const onMove = (e: PointerEvent) => {
      if (dragging && e.pointerId === pid) {
        if (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) > 6) { moved = true; try { box.setPointerCapture(pid) } catch { /* ignore */ } box.dataset.drag = 'true'; setActive(null) }
        if (moved) {
          const now = performance.now(), dtm = Math.max(1, now - lt)
          const daz = -(e.clientX - lx) * 0.006, del = (e.clientY - ly) * 0.006
          tgt.az += daz; tgt.el = clamp(tgt.el + del, EL_MIN, EL_MAX)
          vel.az = clamp(vel.az * 0.6 + (daz / dtm) * 1000 * 0.4, -4, 4); vel.el = clamp(vel.el * 0.6 + (del / dtm) * 1000 * 0.4, -2, 2)
          lx = e.clientX; ly = e.clientY; lt = now
          kick()
        }
        return
      }
      if (e.pointerType === 'mouse') {
        const [x, y] = local(e), id = hit(x, y)
        if (W && H) { par.tx = clamp((x / W) * 2 - 1, -1, 1); par.ty = clamp((y / H) * 2 - 1, -1, 1); kick() }
        box.style.cursor = id ? 'pointer' : 'grab'
        setActive(a => (a === id ? a : id))
      }
    }
    const onUp = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== pid) return
      dragging = false
      delete box.dataset.drag
      if (moved) {
        const idle = performance.now() - lt
        if (reducedRef.current || idle > 90) vel.az = vel.el = 0
        kick()
      } else {
        const [x, y] = local(e), id = hit(x, y)
        if (id) cb.current.onOpen(id)
      }
    }
    const onCancel = () => { dragging = false; delete box.dataset.drag; vel.az = vel.el = 0 }
    const onLeave = () => { if (!dragging) { setActive(null); par.tx = par.ty = 0; kick() } }
    box.addEventListener('pointerdown', onDown); box.addEventListener('pointermove', onMove)
    box.addEventListener('pointerup', onUp); box.addEventListener('pointercancel', onCancel); box.addEventListener('pointerleave', onLeave)

    const resize = () => {
      const r = box.getBoundingClientRect()
      W = Math.round(r.width); H = Math.round(r.height)
      if (!W || !H) return
      renderer.setSize(W, H, false)
      camera.aspect = W / H
      if (!elInit) { elInit = true; ang.el = tgt.el = defEl() }
      applyBodyK()
      if (introT0 >= 0) endIntro()
      updateMask(); fit(); draw(); kick()
    }
    const ro = new ResizeObserver(resize); ro.observe(box)
    // retângulos dos textos que escondem os pontinhos: medidos só quando algo muda de tamanho, não a cada quadro
    const maskRo = new ResizeObserver(() => { updateMask(); draw() })
    ;(box.closest('.scene') ?? document).querySelectorAll<HTMLElement>('[data-dot-mask]').forEach(el => maskRo.observe(el))
    void document.fonts?.ready.then(() => { if (!disposed) { updateMask(); draw() } })
    const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) kick() })
    io.observe(box)
    const onVis = () => { if (!document.hidden) kick() }
    document.addEventListener('visibilitychange', onVis)
    const onLost = (e: Event) => { e.preventDefault(); cb.current.onFail() }
    canvas.addEventListener('webglcontextlost', onLost)

    resize()
    void build().then(kick)

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      ro.disconnect(); maskRo.disconnect(); io.disconnect()
      document.removeEventListener('visibilitychange', onVis)
      canvas.removeEventListener('webglcontextlost', onLost)
      box.removeEventListener('pointerdown', onDown); box.removeEventListener('pointermove', onMove)
      box.removeEventListener('pointerup', onUp); box.removeEventListener('pointercancel', onCancel); box.removeEventListener('pointerleave', onLeave)
      disposables.forEach(d => d.dispose())
      ;(ringTex as Texture | null)?.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    }
  }, [])

  const bind = (id: AstroId) => ({
    onFocus: () => setActive(id), onBlur: () => setActive(a => (a === id ? null : a)),
  })

  return (
    <div ref={boxRef} className="s3-box" data-ready={ready} data-open={open ?? undefined}>
      <nav aria-label={t.solar.navLabel} className="s3-nav" aria-hidden={!ready} {...(!ready ? { inert: true } : {})}>
        {SPECS.map(s => (
          <a key={s.id} ref={el => { linkRefs.current[s.id] = el }} href={`#${s.id}`} className="s3-link" data-active={active === s.id} data-open={open === s.id}
            data-astro-link={s.id} aria-describedby={`s3-h-${s.id}`} aria-expanded={open === s.id} {...bind(s.id)}
            onClick={e => { e.preventDefault(); onOpen(s.id) }}>
            <span className="s3-label font-display">{nav[s.navKey]}</span>
            <span id={`s3-h-${s.id}`} className="sr-only">{hints[s.id]}</span>
          </a>
        ))}
      </nav>
      <div ref={tipRef} aria-hidden="true" className="s3-tip">{active ? hints[active] : ''}</div>
    </div>
  )
}
