import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

const ROOT = process.cwd();
const SOURCES = [
  { dir: path.join(ROOT, 'assets', 'blockbench', 'inbox'), label: 'Blockbench' },
  { dir: path.join(ROOT, 'assets', 'text-to-cad', 'inbox'), label: 'text-to-cad' }
];
const MODELS = path.join(ROOT, 'assets', 'models');
const MANIFEST = path.join(MODELS, 'manifest.json');
const seen = new Map();
const busy = new Set();

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: ROOT, stdio: 'inherit', shell: process.platform === 'win32' });
    child.on('error', reject);
    child.on('close', code => code === 0 ? resolve() : reject(new Error(`${command} exited with code ${code}`)));
  });
}
function safeName(value) {
  return value.toLowerCase().replace(/\.glb$/i, '').replace(/[^a-z0-9_-]+/g, '_').replace(/^[_-]+|[_-]+$/g, '').slice(0, 60) || 'generated_model';
}
async function processModel(source, sourceLabel) {
  if (!path.basename(source).toLowerCase().endsWith('.glb') || busy.has(source)) return;
  busy.add(source);
  try {
    const first = await fs.stat(source);
    await sleep(1800);
    const second = await fs.stat(source);
    if (first.size !== second.size || first.mtimeMs !== second.mtimeMs) return;
    if (second.size < 100) throw new Error('File GLB quá nhỏ; hãy export lại.');
    const header = Buffer.alloc(4);
    const handle = await fs.open(source, 'r');
    try { await handle.read(header, 0, 4, 0); } finally { await handle.close(); }
    if (header.toString('ascii') !== 'glTF') throw new Error('File không có GLB header hợp lệ.');
    const filename = safeName(path.basename(source)) + '.glb';
    const destination = path.join(MODELS, filename);
    await fs.copyFile(source, destination);
    let manifest = { models: [] };
    try { manifest = JSON.parse(await fs.readFile(MANIFEST, 'utf8')); } catch {}
    manifest.models = (manifest.models || []).filter(item => item.file !== `assets/models/${filename}`);
    manifest.models.push({
      name: path.basename(filename, '.glb').replace(/[_-]+/g, ' '),
      file: `assets/models/${filename}`,
      source: sourceLabel,
      importedAt: new Date().toISOString()
    });
    await fs.writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
    console.log(`\nĐã nhận model từ ${sourceLabel}: ${filename}`);
    await run('git', ['add', destination, MANIFEST]);
    try { await run('git', ['commit', '-m', `Add ${sourceLabel} model: ${filename}`]); }
    catch { console.log('Không có thay đổi mới để commit.'); }
    await run('git', ['push']);
    console.log(`Đã đẩy ${filename} lên GitHub. Chờ GitHub Pages cập nhật.\n`);
  } catch (error) {
    console.error(`Lỗi xử lý ${path.basename(source)}:`, error.message);
  } finally { busy.delete(source); }
}
for (const source of SOURCES) await fs.mkdir(source.dir, { recursive: true });
await fs.mkdir(MODELS, { recursive: true });
console.log('VoxelCraft Model Sync đang chạy (Blockbench + text-to-cad).');
for (const source of SOURCES) console.log(`- ${source.label}: ${path.relative(ROOT, source.dir)}`);
console.log('Dừng đồng bộ bằng Ctrl+C.\n');
while (true) {
  for (const source of SOURCES) {
    let entries = [];
    try { entries = await fs.readdir(source.dir, { withFileTypes: true }); } catch {}
    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.toLowerCase().endsWith('.glb')) continue;
      const full = path.join(source.dir, entry.name);
      try {
        const stat = await fs.stat(full);
        const stamp = `${stat.size}:${stat.mtimeMs}`;
        if (seen.get(full) !== stamp) { seen.set(full, stamp); await processModel(full, source.label); }
      } catch (error) { console.error('Không đọc được file:', entry.name, error.message); }
    }
  }
  await sleep(1500);
}
