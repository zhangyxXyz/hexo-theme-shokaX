import fs from 'node:fs/promises'
import path from 'node:path'
import type { Plugin } from 'esbuild'

// Waline 3.16.3 has no public date formatter hook. Adapt its pinned bundle at
// build time, keeping native timestamps, locale strings and reactive updates.
export function adaptWalineTime(source: string, days: number): string {
  // Both full and slim expose the same formatter with different minified names.
  const matches = [...source.matchAll(/a<8\?`\$\{a\} \$\{n\.days\}`:([\w$]+)\(r\)/g)]
  const cutoff = matches[0]?.[0]
  const absolute = matches[0]?.[1]
  const sameDays = [...source.matchAll(/if\(a===0\)\{let e=i%(?:\(24\*3600\*1e3\)|864e5)/g)]
  const sameDay = sameDays[0]?.[0]
  if (matches.length !== 1 || sameDays.length !== 1) {
    throw new Error('Waline time adapter expects @waline/client 3.16.3; review it before upgrading the client.')
  }
  return source
    .replace(cutoff, `a<${days}?\`\${a} \${n.days}\`:${absolute}(r)`)
    .replace(sameDay, `${days === 0 ? `return ${absolute}(r);` : ''}${sameDay}`)
}

export function walineTimePlugin(value: unknown, forkDir?: string): Plugin {
  const days = value ?? 60
  if (typeof days !== 'number' || !Number.isSafeInteger(days) || days < 0) {
    throw new Error('waline.relativeTimeDays must be a non-negative integer')
  }
  return {
    name: 'shokax-waline-relative-time',
    setup(build) {
      let applied = false
      // Always resolve the fork's script and both stylesheets together. A missing
      // asset must fail the build instead of silently loading an npm fallback.
      if (forkDir) {
        const assets = new Map([
          ['@waline/client', 'waline.js'],
          ['@waline/client/style', 'waline.css'],
          ['@waline/client/meta', 'waline-meta.css']
        ])
        build.onResolve({ filter: /^@waline\/client(?:\/|$)/ }, args => {
          const file = assets.get(args.path)
          if (!file) throw new Error(`Unrecognized Seiun Waline import: ${args.path}`)
          return { path: path.join(forkDir, file) }
        })
      }
      const filter = forkDir
        ? /[\\/]waline@seiun[\\/]waline\.js$/
        : /[\\/]@waline[\\/]client[\\/]dist[\\/](?:waline|slim)\.js$/
      build.onLoad({ filter }, async ({ path }) => {
        const contents = adaptWalineTime(await fs.readFile(path, 'utf8'), days)
        applied = true
        return { contents, loader: 'js' }
      })
      build.onEnd(result => {
        if (!applied && !result.errors.length) return { errors: [{ text: 'Waline time adapter did not match the client entry; check the resolved bundle.' }] }
      })
    }
  }
}
