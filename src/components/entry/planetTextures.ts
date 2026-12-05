import { CanvasTexture, DataTexture, LinearFilter, NearestFilter, RedFormat, SRGBColorSpace, UnsignedByteType } from 'three'

export type Kind = 'sun' | 'crater' | 'land' | 'bands' | 'ice' | 'cloud' | 'circuit'

// Paleta Nordeste solar (spec v6 3.2)
export const INK = '#19233D'
const SUN = '#F5B700', CAJU = '#F06A1D', CAJU_D = '#C94E0F', SEA = '#12A38C', SAND = '#F6F5F0', NIGHT = '#2B3A67'

// PRNG determinístico: a arte é a mesma em toda visita
function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type Ctx = CanvasRenderingContext2D
const W = 1024, H = 512 // coordenadas lógicas da arte
// resolução real das texturas: 2x em telas grandes (planeta nítido de perto, com o painel aberto), 1x no celular para poupar memória
const RES = typeof window !== 'undefined' && window.innerWidth >= 768 ? 2 : 1

function canvas(w: number, h: number) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  return [c, c.getContext('2d')!] as const
}
function tex(c: HTMLCanvasElement) {
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8
  return t
}

// Desenha em x e x±W para a textura fechar sem emenda na esfera
function wrap(x: number, r: number, fn: (dx: number) => void) {
  fn(0)
  if (x - r < 0) fn(W)
  if (x + r > W) fn(-W)
}
function disc(g: Ctx, x: number, y: number, r: number, fill: string, lw = 5) {
  wrap(x, r, dx => { g.beginPath(); g.arc(x + dx, y, r, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill() } if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke() } })
}
function blob(g: Ctx, x: number, y: number, rx: number, ry: number, fill: string, rand: () => number, lw = 5, n = 11) {
  const ph = rand() * 6.28, amp = 0.2 + rand() * 0.12
  wrap(x, rx * 1.3, dx => {
    g.beginPath()
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2, k = 1 + amp * Math.sin(a * 3 + ph) + amp * 0.5 * Math.sin(a * 5 + ph * 2)
      const px = x + dx + Math.cos(a) * rx * k, py = y + Math.sin(a) * ry * k
      i ? g.lineTo(px, py) : g.moveTo(px, py)
    }
    g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = lw; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke()
  })
}

// Sol: base amarelo-sol, células convectivas claras e núcleos quentes em caju
function sun(g: Ctx) {
  g.fillStyle = SUN; g.fillRect(0, 0, W, H)
  const r = rng(11)
  for (let i = 0; i < 26; i++) {
    const x = r() * W, y = 70 + r() * (H - 140)
    blob(g, x, y, 34 + r() * 40, 20 + r() * 24, '#FFE169', r, 4)
  }
  for (let i = 0; i < 9; i++) {
    const x = r() * W, y = 100 + r() * (H - 200)
    blob(g, x, y, 22 + r() * 22, 14 + r() * 14, CAJU, r, 4)
    blob(g, x + 2, y, 9 + r() * 8, 6 + r() * 6, CAJU_D, r, 0)
  }
  g.lineWidth = 4; g.strokeStyle = INK; g.lineCap = 'round'
  for (let i = 0; i < 14; i++) { // arcos suaves recortados
    const x = r() * W, y = 60 + r() * (H - 120), rad = 30 + r() * 40
    wrap(x, rad, dx => { g.beginPath(); g.arc(x + dx, y, rad, 3.6, 5.3); g.stroke() })
  }
}

// Atuação: areia dourada + 11 crateras com borda dupla e meia-lua de sombra em caju
function crater(g: Ctx) {
  g.fillStyle = '#EFE6D5'; g.fillRect(0, 0, W, H)
  const r = rng(23), placed: [number, number, number][] = []
  let guard = 0
  while (placed.length < 12 && guard++ < 400) {
    const rad = 26 + r() * 52, x = r() * W, y = 90 + r() * (H - 180)
    if (placed.some(([px, py, pr]) => Math.hypot(Math.min(Math.abs(px - x), W - Math.abs(px - x)), py - y) < pr + rad + 14)) continue
    placed.push([x, y, rad])
    disc(g, x, y, rad, CAJU)
    wrap(x, rad, dx => { // meia-lua de sombra interna
      g.save(); g.beginPath(); g.arc(x + dx, y, rad - 2, 0, Math.PI * 2); g.clip()
      g.beginPath(); g.arc(x + dx + rad * 0.34, y + rad * 0.3, rad * 0.92, 0, Math.PI * 2)
      g.rect(x + dx - rad * 2, y - rad * 2, rad * 4, rad * 4); g.fillStyle = CAJU_D; g.fill('evenodd'); g.restore()
    })
    disc(g, x, y, rad * 0.58, '', 4)
  }
}

// Experiência: oceano verde-mar, continentes areia com planaltos amarelos e arquipélagos
function land(g: Ctx) {
  g.fillStyle = SEA; g.fillRect(0, 0, W, H)
  const r = rng(37)
  const cont: [number, number, number, number][] = [[170, 190, 120, 80], [420, 300, 150, 90], [690, 170, 130, 70], [900, 330, 100, 70], [560, 90, 70, 36]]
  for (const [x, y, rx, ry] of cont) {
    blob(g, x, y, rx, ry, SAND, r, 6, 14)
    blob(g, x + rx * 0.1, y, rx * 0.5, ry * 0.5, SUN, r, 4, 10)
  }
  for (let i = 0; i < 12; i++) blob(g, r() * W, 60 + r() * (H - 120), 12 + r() * 14, 9 + r() * 9, SAND, r, 4, 8)
  g.lineWidth = 3; g.strokeStyle = 'rgba(25,35,61,.35)' // ondas
  for (let i = 0; i < 10; i++) { const x = r() * W, y = 40 + r() * (H - 80); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 14, y - 10, x + 28, y); g.stroke() }
}

// Projetos: faixas onduladas caju/amarelo-sol/caju escuro + vórtice oval
function bands(g: Ctx) {
  const cols = [CAJU, SUN, CAJU_D, CAJU, SUN, CAJU, CAJU_D, SUN]
  const n = cols.length, bh = H / n
  g.fillStyle = CAJU; g.fillRect(0, 0, W, H)
  const wave = (y0: number, y1: number, ph: number) => { // faixa limitada por duas ondas senoidais
    g.beginPath()
    for (let x = 0; x <= W; x += 8) { const y = y0 + Math.sin((x / W) * Math.PI * 4 + ph) * 12; x ? g.lineTo(x, y) : g.moveTo(x, y) }
    for (let x = W; x >= 0; x -= 8) g.lineTo(x, y1 + Math.sin((x / W) * Math.PI * 4 + ph + 0.8) * 12)
    g.closePath()
  }
  cols.forEach((c, i) => { wave(i * bh, (i + 1) * bh + 2, i * 1.3); g.fillStyle = c; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke() })
  const vx = 300, vy = 300
  wrap(vx, 90, dx => {
    g.beginPath(); g.ellipse(vx + dx, vy, 84, 42, 0, 0, Math.PI * 2); g.fillStyle = SUN; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke()
    g.beginPath(); g.ellipse(vx + dx, vy, 44, 20, 0, 0, Math.PI * 2); g.fillStyle = CAJU; g.fill(); g.lineWidth = 4; g.stroke()
  })
}

// Extensão: azul-noite, calotas de gelo em zig-zag, placas facetadas e fendas verde-mar
function ice(g: Ctx) {
  g.fillStyle = NIGHT; g.fillRect(0, 0, W, H)
  const r = rng(51)
  for (let i = 0; i < 22; i++) { // facetas
    const x = r() * W, y = 90 + r() * (H - 180), s = 30 + r() * 44
    wrap(x, s, dx => {
      g.beginPath(); g.moveTo(x + dx - s, y + s * 0.4); g.lineTo(x + dx - s * 0.1, y - s * 0.7); g.lineTo(x + dx + s, y - s * 0.1); g.lineTo(x + dx + s * 0.3, y + s * 0.7); g.closePath()
      g.fillStyle = '#53699E'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke()
    })
  }
  g.lineWidth = 6; g.strokeStyle = SEA; g.lineJoin = 'round'
  for (let i = 0; i < 7; i++) { // fendas
    let x = r() * W, y = 130 + r() * (H - 260)
    g.beginPath(); g.moveTo(x, y)
    for (let k = 0; k < 4; k++) { x += 22 + r() * 22; y += (r() - 0.5) * 50; g.lineTo(x, y) }
    g.stroke()
  }
  const cap = (top: boolean) => {
    g.beginPath(); const y0 = top ? 0 : H
    g.moveTo(0, y0)
    for (let x = 0; x <= W; x += 64) { const k = (x / 64) % 2 ? 96 : 150; g.lineTo(x, top ? k : H - k) }
    g.lineTo(W, y0); g.closePath(); g.fillStyle = SAND; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke()
    g.beginPath(); for (let x = 0; x <= W; x += 64) { const k = ((x / 64) % 2 ? 96 : 150) - 24; x ? g.lineTo(x, top ? k : H - k) : g.moveTo(x, top ? k : H - k) }
    g.lineWidth = 4; g.strokeStyle = '#B9CCEE'; g.stroke()
  }
  cap(true); cap(false)
}

// Contato: azul-noite médio, faixas diagonais de nuvens arredondadas, 3 faróis amarelo-sol
function cloud(g: Ctx) {
  g.fillStyle = '#3F548A'; g.fillRect(0, 0, W, H)
  const r = rng(67)
  for (let b = 0; b < 4; b++) {
    const y = 90 + b * 100
    for (let i = 0; i < 6; i++) {
      const x = ((i + 0.3 * b) * W) / 6 + r() * 20, rad = 24 + r() * 16
      wrap(x, rad * 3, dx => {
        g.beginPath()
        g.arc(x + dx - rad, y + rad * 0.2, rad * 0.8, Math.PI * 0.5, Math.PI * 1.5); g.arc(x + dx, y - rad * 0.4, rad, Math.PI, Math.PI * 2)
        g.arc(x + dx + rad, y + rad * 0.2, rad * 0.8, Math.PI * 1.5, Math.PI * 2.5); g.closePath()
        g.fillStyle = SAND; g.fill(); g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke()
      })
    }
  }
  for (const [x, y] of [[180, 70], [560, 260], [860, 430]]) {
    disc(g, x, y, 17, SUN, 5); disc(g, x, y, 6, SAND, 0)
  }
}

// Competências: ameixa, trilhas de circuito em areia com contorno, chips amarelo-sol e nós verde-mar
function circuit(g: Ctx) {
  g.fillStyle = '#6B4E9B'; g.fillRect(0, 0, W, H)
  const r = rng(83)
  const trace = (pts: [number, number][]) => {
    for (const [w, c] of [[16, INK], [8, SAND]] as const) {
      g.lineWidth = w; g.strokeStyle = c; g.lineJoin = 'round'; g.lineCap = 'round'
      for (const dx of [0, W, -W]) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x + dx, y) : g.moveTo(x + dx, y))); g.stroke() }
    }
  }
  const ends: [number, number][] = []
  for (let i = 0; i < 16; i++) { // trilhas em ângulo reto
    let x = Math.round((r() * W) / 32) * 32, y = 100 + Math.round((r() * (H - 200)) / 32) * 32
    const pts: [number, number][] = [[x, y]]
    for (let k = 0; k < 3; k++) { if (k % 2) y = Math.min(H - 90, Math.max(90, y + (r() < 0.5 ? -1 : 1) * (32 + Math.round(r() * 2) * 32))); else x += 48 + Math.round(r() * 3) * 32; pts.push([x, y]) }
    trace(pts); ends.push(pts[0], pts[pts.length - 1])
  }
  for (const [x, y] of ends) { disc(g, x, y, 13, SEA, 5); disc(g, x, y, 5, SAND, 0) }
  for (const [x, y, s] of [[200, 210, 70], [520, 320, 84], [820, 190, 64], [380, 120, 46], [690, 400, 50]] as const) { // chips
    wrap(x, s, dx => {
      g.lineWidth = 5; g.strokeStyle = INK
      for (let k = -2; k <= 2; k++) { const o = (k * s) / 5; g.beginPath(); g.moveTo(x + dx + o, y - s / 2 - 12); g.lineTo(x + dx + o, y + s / 2 + 12); g.moveTo(x + dx - s / 2 - 12, y + o); g.lineTo(x + dx + s / 2 + 12, y + o); g.stroke() }
      g.beginPath(); g.roundRect(x + dx - s / 2, y - s / 2, s, s, 8); g.fillStyle = SUN; g.fill(); g.lineWidth = 6; g.stroke()
      g.beginPath(); g.roundRect(x + dx - s / 4, y - s / 4, s / 2, s / 2, 4); g.fillStyle = CAJU; g.fill(); g.lineWidth = 4; g.stroke()
    })
  }
  g.fillStyle = 'rgba(25,35,61,.25)' // pontinhos de grade
  for (let x = 16; x < W; x += 64) for (let y = 48; y < H - 32; y += 64) { g.beginPath(); g.arc(x, y, 3, 0, Math.PI * 2); g.fill() }
}

const FN: Record<Kind, (g: Ctx) => void> = { sun, crater, land, bands, ice, cloud, circuit }

export function makePlanetTexture(kind: Kind): CanvasTexture {
  const [c, g] = canvas(W * RES, H * RES)
  g.scale(RES, RES); g.imageSmoothingQuality = 'high'
  FN[kind](g)
  return tex(c)
}

// Anel de Projetos: faixas concêntricas chapadas (u = raio normalizado) com traço escuro nas bordas e entre as faixas
export function makeRingTexture(bands: [number, number, string][] = [[0, 0.34, SAND], [0.34, 0.66, SEA], [0.66, 1, SAND]], edges = [0, 0.34, 0.66, 1], inkW = 24): CanvasTexture {
  const N = 512 * RES, k = inkW * RES
  const [c, g] = canvas(N, 4)
  for (const [a, b, col] of bands) { g.fillStyle = col; g.fillRect(a * N, 0, (b - a) * N + 1, 4) }
  g.fillStyle = INK
  for (const u of edges) g.fillRect(Math.min(N - k / 2, Math.max(0, u * N - k / 2)), 0, k, 4) // ~3px na tela
  const t = tex(c) // com mipmaps: anel sem serrilhado quando visto de longe
  return t
}

// Disco sólido nítido para os pontinhos do espaço
export function makeDotTexture(): CanvasTexture {
  const [c, g] = canvas(128, 128)
  g.beginPath(); g.arc(64, 64, 61, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill()
  const t = new CanvasTexture(c); t.generateMipmaps = false; t.minFilter = LinearFilter
  return t
}

// gradientMap do toon: N faixas de luminância, sem interpolação
export function makeToonGradient(stops: number[]): DataTexture {
  const t = new DataTexture(Uint8Array.from(stops), stops.length, 1, RedFormat, UnsignedByteType)
  t.minFilter = NearestFilter; t.magFilter = NearestFilter; t.generateMipmaps = false; t.needsUpdate = true
  return t
}
