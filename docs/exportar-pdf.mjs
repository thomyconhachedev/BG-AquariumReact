// Exporta los documentos Markdown del proyecto a PDF.
// Uso:  node docs/exportar-pdf.mjs
// Requiere: marked (ya en node_modules) y @playwright/test.
import { chromium } from '@playwright/test'
import { readFile, mkdir, writeFile, rm } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const outDir = path.join(root, 'docs', 'pdf')
const tmpDir = path.join(root, 'docs', '.pdf-tmp')

await mkdir(outDir, { recursive: true })
await mkdir(tmpDir, { recursive: true })

let marked
try {
  marked = (await import('marked')).marked
} catch {
  marked = (await import('marked')).default
}

const DOCUMENTOS = [
  ['ERS.md', 'ERS-BG-Aquarium.pdf'],
  ['INFORME-COBERTURA.md', 'Informe-Cobertura-BG-Aquarium.pdf'],
  ['DOCUMENTACION-APIS.md', 'Documentacion-APIS-BG-Aquarium.pdf'],
  ['INTEGRACION.md', 'APIs-e-Integracion-BG-Aquarium.pdf'],
  ['MANUAL-USUARIO.md', 'Manual-Usuario-BG-Aquarium.pdf'],
]

const CSS = `
@page { size: A4; margin: 18mm 15mm; }
* { box-sizing: border-box; }
body {
  font-family: "Segoe UI", Arial, Helvetica, sans-serif;
  font-size: 10.5pt; line-height: 1.55; color: #111; margin: 0;
}
h1 { font-size: 20pt; margin: 0 0 4px; border-bottom: 2px solid #111; padding-bottom: 6px; }
h2 { font-size: 14pt; margin: 22px 0 8px; border-bottom: 1px solid #bbb; padding-bottom: 4px; }
h3 { font-size: 12pt; margin: 16px 0 6px; }
h4 { font-size: 11pt; margin: 12px 0 4px; }
p { margin: 6px 0; }
ul, ol { margin: 6px 0; padding-left: 22px; }
li { margin: 2px 0; }
table { border-collapse: collapse; width: 100%; margin: 10px 0 14px; font-size: 9pt; }
th, td { border: 1px solid #999; padding: 5px 7px; text-align: left; vertical-align: top; }
th { background: #f0f0f0; font-weight: 600; }
tr { page-break-inside: avoid; }
code { font-family: Consolas, "Courier New", monospace; background: #f4f4f4; padding: 1px 4px; border-radius: 3px; font-size: 9pt; }
pre { background: #f6f6f6; border: 1px solid #ddd; padding: 9px 11px; border-radius: 4px; overflow: hidden; white-space: pre-wrap; word-break: break-word; page-break-inside: avoid; }
pre code { background: none; padding: 0; font-size: 8.5pt; line-height: 1.4; }
blockquote { border-left: 3px solid #888; margin: 10px 0; padding: 4px 12px; color: #333; background: #fafafa; }
img { max-width: 100%; height: auto; display: block; margin: 8px auto; page-break-inside: avoid; border: 1px solid #000; }
hr { border: none; border-top: 1px solid #ccc; margin: 18px 0; }
strong { color: #000; }
a { color: #0645ad; text-decoration: none; word-break: break-all; }
h2, h3 { page-break-after: avoid; }
`

const browser = await chromium.launch()
const page = await browser.newPage()

let hechos = 0
let fallidos = 0

for (const [mdFile, pdfName] of DOCUMENTOS) {
  try {
    const md = await readFile(path.join(root, mdFile), 'utf8')
    const body = marked.parse(md)
    const html = `<!doctype html><html lang="es"><head><meta charset="utf-8">
<base href="file:///${root.replace(/\\/g, '/')}/">
<title>${pdfName}</title>
<style>${CSS}</style></head><body>${body}</body></html>`

    const tmpHtml = path.join(tmpDir, pdfName.replace(/\.pdf$/, '.html'))
    await writeFile(tmpHtml, html, 'utf8')

    await page.goto('file:///' + tmpHtml.replace(/\\/g, '/'), { waitUntil: 'networkidle' })
    await page.waitForTimeout(600)

    await page.pdf({
      path: path.join(outDir, pdfName),
      format: 'A4',
      printBackground: true,
      margin: { top: '18mm', bottom: '18mm', left: '15mm', right: '15mm' },
      displayHeaderFooter: true,
      headerTemplate: '<div></div>',
      footerTemplate:
        '<div style="width:100%;font-size:8px;text-align:center;color:#666;font-family:Arial">' +
        '<span class="pageNumber"></span> / <span class="totalPages"></span></div>',
    })
    console.log(`OK   ${pdfName}`)
    hechos++
  } catch (e) {
    console.log(`FAIL ${pdfName}: ${String(e.message).split('\n')[0]}`)
    fallidos++
  }
}

await browser.close()
await rm(tmpDir, { recursive: true, force: true })

console.log(`\nPDF generados: ${hechos}   Fallidos: ${fallidos}`)
console.log(`Salida: ${outDir}`)
