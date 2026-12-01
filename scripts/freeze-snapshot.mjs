import { mkdir, cp, readdir, readFile, writeFile, symlink } from 'node:fs/promises';
import { resolve, relative, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const project = resolve(fileURLToPath(new URL('..', import.meta.url))), name = process.argv[2];
if (!name || !/^[a-z0-9-]+$/.test(name)) throw Error('Use an explicit lowercase snapshot name');
const snapshot = resolve(project, 'work/v11', name), allowed = resolve(project, 'work/v11') + sep;
if (!snapshot.startsWith(allowed)) throw Error('Snapshot path escapes the task workspace');
async function files(folder) { const result = []; for (const item of await readdir(folder, { withFileTypes: true })) { const path = join(folder, item.name); if (item.isDirectory()) result.push(...await files(path)); else if (item.isFile()) result.push(path); } return result; }
async function fingerprint() {
  const paths = [...await files(join(project, 'src')), ...await files(join(project, 'server')), ...await files(join(project, 'public')), ...await files(join(project, 'scripts')), ...['index.html', 'vite.config.ts', 'tsconfig.json', 'package.json', 'package-lock.json', 'AGENTS.md', 'README.md'].map(file => join(project, file))];
  const entries = {};
  for (const path of paths.sort()) entries[relative(project, path).split(sep).join('/')] = createHash('sha256').update(await readFile(path)).digest('hex');
  return entries;
}
const before = await fingerprint();
await mkdir(snapshot); // Never overwrite a previous candidate, including a failed/partial one.
for (const name of ['src', 'server', 'public', 'scripts', 'index.html', 'vite.config.ts', 'tsconfig.json', 'package.json', 'package-lock.json', 'AGENTS.md', 'README.md']) await cp(join(project, name), join(snapshot, name), { recursive: true, force: false, errorOnExist: true });
// Dependencies stay in the existing project; the frozen runtime source/assets remain independent.
await symlink(join(project, 'node_modules'), join(snapshot, 'node_modules'), 'junction');
const after = await fingerprint(); let stable = JSON.stringify(before) === JSON.stringify(after);
for (const [path, hash] of Object.entries(before)) if (createHash('sha256').update(await readFile(join(snapshot, path))).digest('hex') !== hash) stable = false;
const manifest = { createdAt: new Date().toISOString(), snapshot, stable, approval: 'PENDING_INDEPENDENT_REVIEW', noPrivateEnvironmentCopied: true, hashes: before };
await writeFile(join(snapshot, 'snapshot-manifest.json'), JSON.stringify(manifest, null, 2));
if (!stable) throw Error('Source changed during snapshot. Candidate is unapproved; use a new name after stabilization.');
console.log(JSON.stringify({ snapshot, files: Object.keys(before).length, stable, manifest: join(snapshot, 'snapshot-manifest.json') }));
