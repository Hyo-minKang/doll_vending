// src/ 를 dist/index.html 한 파일로 묶는다 (오프라인·더블클릭 실행 가능)
import { build } from 'esbuild'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false, legalComments: 'none' })
const js = r.outputFiles[0].text.replaceAll('</script', '<\\/script')
const font = f => 'data:font/woff2;base64,' + readFileSync(`node_modules/@fontsource/${f}-normal.woff2`).toString('base64')
const FONTS = { FONT_500K: 'noto-sans-kr/files/noto-sans-kr-korean-500', FONT_500L: 'noto-sans-kr/files/noto-sans-kr-latin-500', FONT_700K: 'noto-sans-kr/files/noto-sans-kr-korean-700', FONT_700L: 'noto-sans-kr/files/noto-sans-kr-latin-700', FONT_HANDL: 'gaegu/files/gaegu-latin-700', FONT_HAND: 'gaegu/files/gaegu-korean-700' }
let css = readFileSync('src/style.css', 'utf8')
for (const [k, f] of Object.entries(FONTS)) css = css.replace(`url(${k})`, () => `url(${font(f)})`)
const html = readFileSync('src/index.html', 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => js)
mkdirSync('dist', { recursive: true })
writeFileSync('dist/index.html', html)
console.log('dist/index.html', (html.length / 1e6).toFixed(2) + 'MB')
