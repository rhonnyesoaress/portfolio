import {
  siApacheairflow, siC, siCloudflare, siCss, siDocker, siFlask, siGithub, siGoogleearthengine, siHtml5, siJavascript, siJinja, siJson,
  siJupyter, siKubernetes, siLinux, siMysql, siNeon, siNumpy, siOllama, siOpenjdk, siPandas, siPlotly, siPostgresql, siPydantic, siPython,
  siScikitlearn, siTensorflow, siUptimekuma, type SimpleIcon,
} from 'simple-icons'

// Logos (Simple Icons, CC0) das tecnologias citadas em skills; a chave é o início do nome no JSON (igual em PT e EN)
const LOGOS: [string, SimpleIcon][] = [
  ['Python', siPython], ['JavaScript', siJavascript], ['Java', siOpenjdk], ['C', siC], ['HTML', siHtml5], ['CSS', siCss],
  ['Flask', siFlask], ['Jinja', siJinja], ['APIs REST/JSON', siJson], ['REST/JSON APIs', siJson],
  ['PostgreSQL', siPostgresql], ['MySQL', siMysql], ['Neon', siNeon],
  ['Pandas', siPandas], ['NumPy', siNumpy], ['Google Earth Engine', siGoogleearthengine], ['Jupyter', siJupyter], ['Plotly', siPlotly],
  ['Scikit-learn', siScikitlearn], ['TensorFlow', siTensorflow], ['Ollama', siOllama], ['Pydantic', siPydantic],
  ['Git/GitHub', siGithub], ['Docker', siDocker], ['Linux', siLinux], ['Cloudflare', siCloudflare], ['Uptime Kuma', siUptimekuma],
  ['Kubernetes', siKubernetes], ['Apache Airflow', siApacheairflow],
]

// Tecnologias sem logo no Simple Icons: selo com sigla
const BADGES: Record<string, string> = {
  SQL: 'SQL', 'Power BI': 'BI', Matplotlib: 'Mpl', XGBoost: 'XGB', 'AWS (Cloud Practitioner)': 'AWS',
  Meltano: 'Mel', Embulk: 'Emb', 'Azure Data Factory': 'ADF',
}

export type Tech = { kind: 'logo'; icon: SimpleIcon; light: boolean } | { kind: 'badge'; text: string } | { kind: 'concept' }

// luminância relativa: logos muito claras ganham fundo escuro para ter contraste sobre o painel claro
function lum(hex: string) {
  const c = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}

export function techOf(name: string): Tech {
  const hit = LOGOS.find(([k]) => name === k || (k.length > 1 && name.startsWith(k + ' ')) || (k === 'Neon' && name.startsWith('Neon')))
  if (hit) return { kind: 'logo', icon: hit[1], light: 1.05 / (lum(hit[1].hex) + 0.05) < 2.2 }
  if (BADGES[name]) return { kind: 'badge', text: BADGES[name] }
  return { kind: 'concept' }
}
