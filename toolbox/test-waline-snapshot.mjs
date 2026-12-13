import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import fs from 'node:fs/promises'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const root = fileURLToPath(new URL('../', import.meta.url))
const vendor = fileURLToPath(new URL('../vendor/waline@seiun/', import.meta.url))
const release = JSON.parse(await fs.readFile(new URL('../vendor/waline@seiun/version.json', import.meta.url), 'utf8'))
const native = await fs.readFile(new URL('../vendor/waline@seiun/waline.js', import.meta.url), 'utf8')
const readme = await fs.readFile(new URL('../vendor/waline@seiun/README.md', import.meta.url), 'utf8')
assert.match(release.commit, /^[a-f0-9]{40}$/)
for (const field of [release.commit, release.version, release.clientVersion, createHash('sha256').update(native).digest('hex')]) {
  assert.ok(readme.includes(field), 'release provenance mismatch: ' + field)
}
assert.ok(native.includes('wl-preview-toggle') && native.includes('aria-pressed'), 'native preview control')
const utility = await build({
  absWorkingDir: root, entryPoints: ['scripts/utils/waline-time.ts'],
  bundle: true, write: false, platform: 'node', format: 'cjs'
})
const module = { exports: {} }
new Function('require', 'module', 'exports', utility.outputFiles[0].text)(createRequire(import.meta.url), module, module.exports)
const { walineTimePlugin } = module.exports

// Exercise both actual consumers, including the guestbook's async metadata CSS.
const bundle = forkDir => build({
  absWorkingDir: root, entryPoints: ['source/js/_app/components/comments.ts', 'source/js/_app/components/statistics/comment-list.ts'],
  bundle: true, write: false, outdir: 'test-dist', metafile: true, logLevel: 'silent',
  format: 'esm', splitting: true, platform: 'browser', external: ['shiki', 'shiki/*'],
  plugins: [walineTimePlugin(60, forkDir)]
})
for (const dir of [undefined, vendor]) {
  const result = await bundle(dir)
  const inputs = Object.keys(result.metafile.inputs)
  const js = result.outputFiles.filter(file => file.path.endsWith('.js')).map(file => file.text).join('\n')
  assert.doesNotMatch(js, /wl-user-(list|wall)/, 'no UserList widget in the comment or statistics bundle')
  if (dir) {
    for (const asset of ['waline.js', 'waline.css', 'waline-meta.css']) {
      assert.ok(inputs.includes('vendor/waline@seiun/' + asset), asset)
    }
    assert.ok(!inputs.some(file => file.includes('@waline/client/')), 'no mixed npm assets')
    assert.ok(js.includes(release.clientVersion) && js.includes('https://github.com/zhangyxXyz/waline'))
  } else {
    assert.ok(inputs.some(file => file.endsWith('@waline/client/dist/slim.js')))
    assert.ok(!inputs.some(file => file.includes('waline@seiun/')))
  }
}
await assert.rejects(bundle(vendor + 'missing'), /Cannot read|Could not read|ENOENT/, 'never fall back to npm on a missing snapshot')
console.log('Waline snapshot: independent JS/CSS, native preview, no UserList and no automatic fallback passed.')
