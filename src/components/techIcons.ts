import {
  siApacheairflow, siC, siCloudflare, siCss, siDocker, siFlask, siGithub, siGoogleearthengine, siHtml5, siJavascript, siJinja, siJson,
  siJupyter, siKubernetes, siLinux, siMysql, siNeon, siNumpy, siOllama, siPandas, siPlotly, siPostgresql, siPydantic, siPython,
  siScikitlearn, siTensorflow, siUptimekuma, type SimpleIcon,
} from 'simple-icons'

// Logos (Simple Icons, CC0) das tecnologias citadas em skills; a chave é o início do nome no JSON (igual em PT e EN)
const LOGOS: [string, SimpleIcon][] = [
  ['Python', siPython], ['JavaScript', siJavascript], ['C', siC], ['HTML', siHtml5], ['CSS', siCss],
  ['Flask', siFlask], ['Jinja', siJinja], ['APIs REST/JSON', siJson], ['REST/JSON APIs', siJson],
  ['PostgreSQL', siPostgresql], ['MySQL', siMysql], ['Neon', siNeon],
  ['Pandas', siPandas], ['NumPy', siNumpy], ['Google Earth Engine', siGoogleearthengine], ['Jupyter', siJupyter], ['Plotly', siPlotly],
  ['Scikit-learn', siScikitlearn], ['TensorFlow', siTensorflow], ['Ollama', siOllama], ['Pydantic', siPydantic],
  ['Git/GitHub', siGithub], ['Docker', siDocker], ['Linux', siLinux], ['Cloudflare', siCloudflare], ['Uptime Kuma', siUptimekuma],
  ['Kubernetes', siKubernetes], ['Apache Airflow', siApacheairflow],
]

// Logos que não existem no Simple Icons: arquivos em public/logos/tech (Devicon MIT, Wikimedia e avatares oficiais)
const IMAGES: Record<string, string> = {
  Java: 'java.svg', Matplotlib: 'matplotlib.svg', 'AWS (Cloud Practitioner)': 'aws.svg', 'Azure Data Factory': 'adf.svg',
  'Power BI': 'powerbi.svg', XGBoost: 'xgboost.webp', Meltano: 'meltano.webp', Embulk: 'embulk.webp',
}

export type Tech = { kind: 'logo'; icon: SimpleIcon; light: boolean } | { kind: 'img'; src: string } | { kind: 'sql' } | { kind: 'concept' }

// luminância relativa: logos muito claras ganham fundo escuro para ter contraste sobre o painel claro
function lum(hex: string) {
  const c = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}

export function techOf(name: string): Tech {
  const hit = LOGOS.find(([k]) => name === k || (k.length > 1 && name.startsWith(k + ' ')) || (k === 'Neon' && name.startsWith('Neon')))
  if (hit) return { kind: 'logo', icon: hit[1], light: 1.05 / (lum(hit[1].hex) + 0.05) < 2.2 }
  if (IMAGES[name]) return { kind: 'img', src: `/logos/tech/${IMAGES[name]}` }
  if (name === 'SQL') return { kind: 'sql' }
  return { kind: 'concept' }
}
