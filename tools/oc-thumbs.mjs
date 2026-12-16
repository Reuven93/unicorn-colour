// Download Openclipart thumbnails (200px) for a list of ids. Run: node tools/oc-thumbs.mjs <dir> id1 id2 ...
import { writeFileSync, existsSync } from 'node:fs';
const [dir, ...ids] = process.argv.slice(2);
for (const id of ids) {
  const f = `${dir}/${id}.png`;
  if (existsSync(f)) continue;
  const r = await fetch(`https://openclipart.org/image/400px/${id}`, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  writeFileSync(f, Buffer.from(await r.arrayBuffer()));
  console.log(id, r.status);
}
