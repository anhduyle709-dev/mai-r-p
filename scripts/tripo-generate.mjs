import fs from 'node:fs/promises';
import path from 'node:path';

const apiKey = process.env.TRIPO_API_KEY;
if (!apiKey) throw new Error('Thiếu GitHub Secret TRIPO_API_KEY.');

const prompt = (process.env.MODEL_PROMPT || '').trim();
const rawName = (process.env.MODEL_FILENAME || 'ai_asset').trim();
const filename = rawName.toLowerCase().replace(/[^a-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60);
if (!prompt) throw new Error('Bạn chưa nhập mô tả model.');
if (!filename) throw new Error('Tên file không hợp lệ.');

const base = 'https://openapi.tripo3d.com/v3';
const headers = { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

console.log('Đang gửi yêu cầu tạo model tới Tripo...');
const create = await fetch(`${base}/generation/text-to-model`, {
  method: 'POST',
  headers,
  body: JSON.stringify({ prompt, model: 'v3.1-20260211', texture: true, pbr: true })
});
const created = await create.json();
if (!create.ok || created.code !== 0 || !created.data?.task_id) {
  throw new Error(`Tripo không tạo được tác vụ: ${JSON.stringify(created)}`);
}
const taskId = created.data.task_id;
console.log(`Đã tạo tác vụ ${taskId}; đang chờ model...`);

let output;
for (let attempt = 0; attempt < 150; attempt++) {
  await sleep(2000);
  const response = await fetch(`${base}/tasks/${encodeURIComponent(taskId)}`, { headers: { Authorization: `Bearer ${apiKey}` } });
  const payload = await response.json();
  if (!response.ok || payload.code !== 0) throw new Error(`Không kiểm tra được tác vụ: ${JSON.stringify(payload)}`);
  const task = payload.data;
  console.log(`Tripo: ${task.status} - ${task.progress ?? 0}%`);
  if (task.status === 'success') { output = task.output; break; }
  if (['failed', 'cancelled', 'banned', 'expired'].includes(task.status)) {
    throw new Error(`Tác vụ Tripo kết thúc với trạng thái: ${task.status}`);
  }
}
if (!output?.model_url) throw new Error('Hết thời gian chờ Tripo hoặc không có model_url.');

const directory = path.join('assets', 'models');
await fs.mkdir(directory, { recursive: true });
const file = `${filename}.glb`;
const modelResponse = await fetch(output.model_url);
if (!modelResponse.ok) throw new Error(`Tải GLB thất bại: HTTP ${modelResponse.status}`);
const bytes = Buffer.from(await modelResponse.arrayBuffer());
if (bytes.length < 100) throw new Error('File GLB nhận được quá nhỏ hoặc không hợp lệ.');
await fs.writeFile(path.join(directory, file), bytes);

const manifestPath = path.join(directory, 'manifest.json');
let manifest = { models: [] };
try { manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8')); } catch {}
manifest.models = (manifest.models || []).filter(item => item.file !== `assets/models/${file}`);
manifest.models.push({
  name: filename.replace(/[_-]+/g, ' '),
  file: `assets/models/${file}`,
  prompt,
  createdAt: new Date().toISOString()
});
await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log(`Đã lưu assets/models/${file} (${bytes.length} bytes) và cập nhật manifest.`);
