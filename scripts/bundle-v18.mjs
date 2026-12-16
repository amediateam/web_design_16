import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import zlib from 'node:zlib';import assert from 'node:assert/strict';
const out='production-v18';fs.mkdirSync(out,{recursive:true});
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const walk=p=>fs.readdirSync(p,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(p,e.name)):[path.join(p,e.name)]);
const files=walk('dist').sort().map(p=>{const b=fs.readFileSync(p);return {path:p.slice(5),kind:path.extname(p).slice(1),bytes:b.length,gzipBytes:zlib.gzipSync(b,{level:9}).length,brotliBytes:zlib.brotliCompressSync(b).length,sha256:sha(b)}});
const html=fs.readFileSync('dist/index.html','utf8');const tags=[...html.matchAll(/<(?:script|link)\b[^>]*>/gi)].map(m=>m[0]);
const references=tags.flatMap(tag=>[...tag.matchAll(/\b(?:src|href)="([^"]+)"/g)].map(m=>m[1]));
for(const p of references){assert.ok(p.startsWith('/')&&!p.startsWith('//'),p);assert.ok(files.some(f=>f.path===p.slice(1)),p)}
assert.ok(!files.some(f=>f.kind==='map'));assert.match(html,/name="robots" content="noindex,nofollow"/);assert.match(html,/connect-src 'none'/);assert.match(html,/form-action 'none'/);
const inventory={scope:'LOCAL_PRODUCTION_DIST_ONLY',files,references,totals:{files:files.length,rawBytes:files.reduce((n,x)=>n+x.bytes,0),gzipBytes:files.reduce((n,x)=>n+x.gzipBytes,0),brotliBytes:files.reduce((n,x)=>n+x.brotliBytes,0),jsFiles:files.filter(x=>x.kind==='js').length,jsBytes:files.filter(x=>x.kind==='js').reduce((n,x)=>n+x.bytes,0),cssFiles:files.filter(x=>x.kind==='css').length,sourceMaps:files.filter(x=>x.kind==='map').length},limitations:['Compressed sizes are offline estimates, not HTTP content encoding','File inventory and observed requests are not an original source-module graph']};
assert.ok(inventory.totals.jsBytes<1000000,'Local JS laboratory ceiling');fs.writeFileSync(out+'/bundle-inventory.json',JSON.stringify(inventory,null,2)+'\n');console.log('V1.8 BUNDLE',JSON.stringify(inventory.totals));
