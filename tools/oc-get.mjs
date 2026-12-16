// Download Openclipart SVGs and read title/author/licence from each item's own page.
// Run: node tools/oc-get.mjs <dir> id1 id2 ...   -> <dir>/<id>.svg and prints "id | title | author | licence"
import { writeFileSync, existsSync } from 'node:fs';
const [dir, ...ids] = process.argv.slice(2);
const H = { headers: { 'User-Agent': 'Mozilla/5.0' } };
for (const id of ids) {
  const f = `${dir}/${id}.svg`;
  if (!existsSync(f)) writeFileSync(f, Buffer.from(await (await fetch(`https://openclipart.org/download/${id}`, H)).arrayBuffer()));
  const page = await (await fetch(`https://openclipart.org/detail/${id}`, H)).text();
  const title = (page.match(/<title>([^<]*)<\/title>/) || [])[1];
  const author = (page.match(/href="\/artist\/([^"]+)"/) || [])[1];
  const lic = (page.match(/(CC0|Public Domain|creativecommons\.org\/[a-z/.0-9]+)/i) || [])[1];
  console.log([id, title && title.trim(), author, lic].join(' | '));
}
