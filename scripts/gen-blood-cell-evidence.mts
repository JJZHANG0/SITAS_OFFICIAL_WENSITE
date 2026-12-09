/** Usage: node --import tsx scripts/gen-blood-cell-evidence.mts <CDC PNG> [Python with Pillow] */
import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { PNG } from 'pngjs'
import { fingerprintRaster } from '../src/lib/lsbWatermark.ts'
import { parseManifestJson, runVerification, sha256Hex } from '../src/lib/verifyImage.ts'

const [, , input, python = 'python3'] = process.argv
if (!input) throw new Error('Provide the original PNG payload from CDC PHIL #15133')
const destination = 'public/samples/blood-cell'
const reference = 'cdc-phil-15133.png'
const modified = 'controlled-modification.png'
const block = 32
const edit = { x: 2024, y: 1368, width: 640, height: 560, gain: 1.22, feather: 64 }
const source = {
  id: 15133,
  author: 'CDC / Dr. Candler Ballard',
  archive: 'CDC Public Health Image Library (PHIL)',
  url: 'https://wwwn.cdc.gov/phil/Details.aspx?pid=15133',
  license: 'Public domain',
}

await mkdir(join(destination, 'display'), { recursive: true })
const referenceBytes = await readFile(input)
const referenceHash = await sha256Hex(Uint8Array.from(referenceBytes).buffer)
if (referenceHash !== 'f418da0b9c506a04c628129f07d5ed85a4ef3741ccc43d40fac02b85e079b83c') {
  throw new Error('The source bytes differ from the archived CDC reference')
}
const referencePath = join(destination, reference)
if (resolve(input) !== resolve(referencePath)) await copyFile(input, referencePath)
execFileSync(python, ['-c', `
import json, pathlib, sys
from PIL import Image
original, output, edit = sys.argv[1], pathlib.Path(sys.argv[2]), json.loads(sys.argv[3])
ref = Image.open(original).convert('RGBA')
result = ref.copy()
pixels = result.load()
x, y, w, h, f = [edit[key] for key in ('x', 'y', 'width', 'height', 'feather')]
for dy in range(h):
    for dx in range(w):
        rx, ry = min(1, dx / f, (w - 1 - dx) / f), min(1, dy / f, (h - 1 - dy) / f)
        weight = (rx * rx * (3 - 2 * rx)) * (ry * ry * (3 - 2 * ry))
        gain = 1 + (edit['gain'] - 1) * weight
        r, g, b, a = pixels[x + dx, y + dy]
        pixels[x + dx, y + dy] = tuple(min(255, round(value * gain)) for value in (r, g, b)) + (a,)
result.save(output / 'controlled-modification.png')
for name, image in (('reference', ref), ('modified', result)):
    display = image.convert('RGB').resize((1827, 1203), Image.Resampling.LANCZOS)
    display.save(output / 'display' / (name + '.webp'), quality=88, method=6)
`, input, destination, JSON.stringify(edit)], { stdio: 'inherit' })

const editedBytes = await readFile(join(destination, modified))
const original = PNG.sync.read(referenceBytes)
const edited = PNG.sync.read(editedBytes)
const { width, height } = original
if (edited.width !== width || edited.height !== height) throw new Error('Expected identical raster dimensions')
const grid = [Math.ceil(height / block), Math.ceil(width / block)]
const initial = await fingerprintRaster(original, block)
const after = await fingerprintRaster(edited, block)
const referenceBlocks = Buffer.concat(initial)
const modifiedBlocks = Buffer.concat(after)
const badBlocks = initial.flatMap((value, index) => Buffer.compare(value, after[index]) === 0 ? [] : [index])

const manifest = {
  manifestId: 'sitas-demo-cdc-phil-15133',
  kind: 'Imported Reference Image / Demonstration Manifest',
  file: reference,
  width, height,
  algorithm: 'SHA-256',
  contentHash: referenceHash,
  source,
  fingerprints: {
    algorithm: 'SITAS LSB v0 cleared RGB, first 32 bits of SHA-256 per block',
    block, grid, order: 'row-major', encoding: 'base64', reference: referenceBlocks.toString('base64'),
  },
}
const manifestText = JSON.stringify(manifest, null, 2) + '\n'
const parsed = parseManifestJson(manifestText)
const matches = await Promise.all([
  runVerification(new File([Uint8Array.from(referenceBytes)], reference), manifestText),
  runVerification(new File([Uint8Array.from(editedBytes)], modified), manifestText),
])
if (!parsed || matches[0].kind !== 'attested' || matches[1].kind !== 'mismatch' || !badBlocks.length) {
  throw new Error('Expected reference hash match, modified hash mismatch and real differing blocks')
}
const evidence = {
  block, grid, width, height, badBlocks, edit, source,
  manifest: 'blood-cell.sitas.json',
  assets: { reference, modified, blockData: 'block-fingerprints.json' },
  manifestHash: parsed.contentHash,
  referenceHash: matches[0].imageHash,
  modifiedHash: matches[1].imageHash,
}
await Promise.all([
  writeFile(join(destination, evidence.manifest), manifestText),
  writeFile(join(destination, evidence.assets.blockData), JSON.stringify({ ...manifest.fingerprints, modified: modifiedBlocks.toString('base64'), badBlocks }) + '\n'),
  writeFile('src/data/bloodCellEvidence.json', JSON.stringify(evidence, null, 2) + '\n'),
])
console.log(`${badBlocks.length} / ${initial.length} differing blocks (${(100 * badBlocks.length / initial.length).toFixed(2)}%)`)
