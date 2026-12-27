import { createServer } from 'node:http';
import { writeFile } from 'node:fs/promises';
import { Buffer } from 'node:buffer';
import { URL } from 'node:url';
let count = 0;
const allowed = new Set(['moon-faceted.png', 'lunar-meadow.png', 'meadow-lake.png', 'night-clouds.png', 'horizon-clouds.png']);
const server = createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }
  if (req.method !== 'POST') { res.writeHead(405); res.end(); return; }
  try {
    let data = '';
    for await (const chunk of req) { data += chunk; if (data.length > 12000000) throw new Error('Too large'); }
    const { name, image } = JSON.parse(data);
    if (!allowed.has(name)) throw new Error('Unknown asset');
    await writeFile(new URL('../public/' + name, import.meta.url), Buffer.from(image.split(',')[1], 'base64'));
    res.end('Saved ' + name);
    if (++count === 2) server.close();
  } catch (error) { res.writeHead(400); res.end(error.message); }
});
server.listen(4174, '127.0.0.1');
