// Gera os ícones PNG do app a partir do Z da marca (roda antes do build).
import sharp from 'sharp'
import { readFileSync, mkdirSync } from 'node:fs'

const BEGE = '#decfbe'
const CREME = '#f5f0e8'
const z = readFileSync('public/marca/z.svg')
const logo = readFileSync('public/marca/logo.svg')
mkdirSync('public/icons', { recursive: true })

async function icone(arquivo, lado, parte = 0.5) {
  const alto = Math.round(lado * parte)
  const marca = await sharp(z, { density: 600 }).resize({ height: alto }).png().toBuffer()
  const { width = alto } = await sharp(marca).metadata()
  await sharp({ create: { width: lado, height: lado, channels: 4, background: BEGE } })
    .composite([{ input: marca, top: Math.round((lado - alto) / 2), left: Math.round((lado - width) / 2) }])
    .png()
    .toFile(arquivo)
}

await icone('public/icons/icon-192.png', 192)
await icone('public/icons/icon-512.png', 512)
await icone('public/icons/icon-maskable-512.png', 512, 0.42)
await icone('public/icons/apple-touch-icon.png', 180)

// Imagem de compartilhamento: logo no centro do creme.
const logoPng = await sharp(logo, { density: 300 }).resize(420, 420).png().toBuffer()
await sharp({ create: { width: 1200, height: 630, channels: 4, background: CREME } })
  .composite([{ input: logoPng, top: 105, left: 390 }])
  .png()
  .toFile('public/og.png')
console.log('ícones gerados')
