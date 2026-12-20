import fs from 'node:fs/promises';
import path from 'node:path';

const manifestPath = path.join('assets', 'models', 'manifest.json');
const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
if (!Array.isArray(manifest.models)) throw new Error('manifest.models phải là một mảng.');

for (const item of manifest.models) {
  if (!item.file || typeof item.file !== 'string') throw new Error('Một model bị thiếu đường dẫn file.');
  const normalized = path.normalize(item.file);
  if (!normalized.startsWith(path.join('assets', 'models') + path.sep)) {
    throw new Error(`Đường dẫn model nằm ngoài assets/models: ${item.file}`);
  }
  const data = await fs.readFile(normalized);
  if (data.length < 100 || data.subarray(0, 4).toString('ascii') !== 'glTF') {
    throw new Error(`GLB không hợp lệ hoặc quá nhỏ: ${item.file}`);
  }
  console.log(`OK ${item.file} (${data.length} bytes)`);
}
console.log(`Đã kiểm tra ${manifest.models.length} model.`);
