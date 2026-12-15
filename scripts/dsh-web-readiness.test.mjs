import assert from 'node:assert/strict';
import test from 'node:test';
import { localDshUrl } from './dsh-web-readiness.mjs';
test('startup authentication stays bound to the local server and newest launch', () => {
 const logs='http://127.0.0.1:3080/?token=old\nhttp://127.0.0.1:3090/?token=other\nhttp://evil.test:3080/?token=bad\nhttp://127.0.0.1:3080/?token=new';
 assert.equal(localDshUrl(logs,3080),'http://127.0.0.1:3080/?token=new');
 assert.equal(localDshUrl('',3080),'http://127.0.0.1:3080/');
});

import http from 'node:http';
import { dshReadiness } from './dsh-web-readiness.mjs';
test('readiness verifies authenticated content, rejects a bare 401 and unreachable server', async (t) => {
  const server = http.createServer((req,res) => {
    if(req.url==='/?token=fixture') {res.writeHead(303,{'set-cookie':'session=fixture; HttpOnly','location':'/'});res.end();}
    else if(req.headers.cookie==='session=fixture') {res.writeHead(200);res.end('DSH');}
    else {res.writeHead(401);res.end();}
  });
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
  const port=server.address().port;
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  assert.equal((await dshReadiness(port)).ready,false);
  const ready=await dshReadiness(port,undefined,`http://127.0.0.1:${port}/?token=fixture`);
  assert.equal(ready.ready,true);assert.equal(ready.status,200);
  await new Promise(resolve=>server.close(resolve));
  assert.equal((await dshReadiness(port)).ready,false);
});

test('an authenticated homepage alone cannot certify the Vibeify services', async (t) => {
  const calls = [];
  let failure;
  const server = http.createServer(async (req, res) => {
    if (req.url === '/?token=fixture') {
      res.writeHead(303, { 'set-cookie': 'session=fixture; HttpOnly', location: '/' });
      return res.end();
    }
    if (req.headers.cookie !== 'session=fixture') return res.writeHead(401).end();
    if (req.url === '/') return res.end('DSH');
    if (req.method !== 'POST' || req.headers.origin !== 'http://' + req.headers.host) return res.writeHead(403).end();
    calls.push(req.url);
    let body = '';
    for await (const chunk of req) body += chunk;
    const message = JSON.parse(body);
    assert.equal(message.type, 'client-request');
    assert.equal(message.method, req.url.split('/').at(-1));
    assert.deepEqual(message.payload, {});
    if (failure === req.url) return res.writeHead(500).end();
    res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    res.end(JSON.stringify({
      type: 'server-response', rpcId: failure === 'id' ? 'wrong' : message.rpcId,
      result: { ok: failure !== 'result', value: {} },
    }));
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  t.after(() => new Promise(resolve => server.close(resolve)));
  const port = server.address().port;
  const startup = 'http://127.0.0.1:' + port + '/?token=fixture';
  const testServices = (mode) => dshReadiness(port, undefined, startup, mode);
  assert.equal((await testServices()).ready, true);
  assert.deepEqual(calls, []);
  assert.equal((await testServices('experience')).ready, true);
  assert.deepEqual(calls.splice(0), ['/vibeify-updates/check', '/dsh-visuals/capabilities']);
  assert.equal((await testServices('chatgpt')).ready, true);
  assert.deepEqual(calls.splice(0), ['/vibeify-updates/check', '/dsh-visuals/capabilities', '/vibeify-codex-models/status']);
  for (failure of ['/vibeify-updates/check', '/dsh-visuals/capabilities', '/vibeify-codex-models/status', 'id', 'result']) {
    assert.equal((await testServices('chatgpt')).ready, false);
  }
  assert.equal((await testServices('unknown')).ready, false);
});
