// Renderiza los diagramas de docs/diagrams-src/*.mmd a PNG con borde 1px negro.
// Uso:  node docs/diagrams-src/render.mjs
// Deps: mermaid (npm i --no-save mermaid) y @playwright/test (ya instalado).
//
// Se usa una pestaña nueva por diagrama para evitar cualquier fuga de estado
// entre iteraciones (mermaid cachea el último render en la página).
import { chromium } from '@playwright/test'
import { readdir, mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..', '..')

// Los archivos `int*` van a docs/img/integracion; el resto a docs/img/ers.
function outDirFor(file) {
  const sub = file.startsWith('int') ? 'integracion' : 'ers'
  return path.join(root, 'docs', 'img', sub)
}

// Cadena que DEBE aparecer en el SVG renderizado, para validar que el
// diagrama correcto se escribió en el archivo correcto.
const MARKERS = {
  'fig1-casos-de-uso.mmd': ['Gestionar', 'Vendedor'],
  'fig2-er.mmd': ['order_status_history', 'variant'],
  'fig3-clases.mmd': ['ProtectedRoute', 'HttpCapa'],
  'fig4-secuencia-compra.mmd': ['order-service', 'checkout'],
  'int1-arquitectura.mmd': ['db_auth', 'OpenFeign'],
}

await mkdir(path.join(root, 'docs', 'img', 'ers'), { recursive: true })
await mkdir(path.join(root, 'docs', 'img', 'integracion'), { recursive: true })

const files = (await readdir(here)).filter((f) => f.endsWith('.mmd')).sort()
const browser = await chromium.launch()

let ok = 0
let fail = 0

for (const file of files) {
  const src = await readFile(path.join(here, file), 'utf8')
  const outName = file.replace(/\.mmd$/, '.png')
  const outPath = path.join(outDirFor(file), outName)

  const page = await browser.newPage({ deviceScaleFactor: 2 })

  try {
    await page.goto('file:///' + path.join(here, 'render.html').replace(/\\/g, '/'))

    const svg = await page.evaluate(async (text) => {
      window.mermaid.initialize({
        startOnLoad: false,
        theme: 'base',
        themeVariables: {
          fontFamily: 'Segoe UI, Arial, Helvetica, sans-serif',
          fontSize: '15px',
          primaryColor: '#f7f7f7',
          primaryTextColor: '#000000',
          primaryBorderColor: '#000000',
          lineColor: '#000000',
          secondaryColor: '#ffffff',
          tertiaryColor: '#ffffff',
        },
        flowchart: { useMaxWidth: false, htmlLabels: true, curve: 'basis' },
        er: { useMaxWidth: false, fontSize: 14 },
        sequence: {
          useMaxWidth: false,
          actorFontSize: 15,
          noteFontSize: 14,
          messageFontSize: 15,
        },
        class: { useMaxWidth: false },
      })
      const { svg } = await window.mermaid.render('diagram', text)
      return svg
    }, src)

    // Validación: el SVG debe contener los marcadores esperados de ESTE diagrama.
    const missing = (MARKERS[file] ?? []).filter((m) => !svg.includes(m))
    if (missing.length) {
      throw new Error(`SVG no corresponde al archivo (faltan: ${missing.join(', ')})`)
    }

    await page.evaluate((markup) => {
      const host = document.getElementById('frame')
      host.innerHTML = ''
      const box = document.createElement('div')
      box.style.cssText =
        'display:inline-block;background:#fff;border:1px solid #000;padding:14px;box-sizing:border-box;'
      const inner = document.createElement('div')
      inner.innerHTML = markup
      box.appendChild(inner)
      host.appendChild(box)
    }, svg)

    await page.locator('#frame > div').screenshot({ path: outPath, type: 'png' })
    console.log(`OK   ${outName}  <- ${file}`)
    ok++
  } catch (err) {
    console.log(`FAIL ${file}: ${String(err.message).split('\n')[0]}`)
    fail++
  } finally {
    await page.close()
  }
}

await browser.close()
console.log(`\nRenderizadas: ${ok}   Fallidas: ${fail}`)
console.log(`Salida: docs/img/ers · docs/img/integracion`)
