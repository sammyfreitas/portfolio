// Build the immutable legacy snapshot alongside the new portfolio.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, cpSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const snapshot = '2443302fdb806c02e2b88709d905f116924ed649'
const root = process.cwd()
const temp = mkdtempSync(join(tmpdir(), 'portfolio-legacy-'))
const checkout = join(temp, 'source')
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const run = (cmd, args, cwd = root) => execFileSync(cmd, args, { cwd, stdio: 'inherit' })
const base = process.env.CF_PAGES === '1' ? '/old/' : '/portfolio/old/'
try {
  run('git', ['fetch', '--no-tags', 'origin', 'refs/heads/archive/pre-v3'])
  run('git', ['worktree', 'add', '--detach', checkout, snapshot])
  run(npm, ['ci'], checkout)
  run(npm, ['run', 'build', '--', '--base', base], checkout)
  const output = resolve(root, 'dist', 'old')
  rmSync(output, { recursive: true, force: true })
  cpSync(join(checkout, 'dist'), output, { recursive: true })
  if (!existsSync(join(output, 'index.html'))) throw new Error('Legacy index missing')
  console.log('Legacy portfolio built at ' + base)
} finally {
  if (existsSync(checkout)) run('git', ['worktree', 'remove', '--force', checkout])
  rmSync(temp, { recursive: true, force: true })
}
