import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { Readable } from "node:stream";

import { registerVisualRpc, VISUAL_RPC_CHANNEL } from "./visual-rpc.js";

function harness() {
  let route;
  const ctx = {
    webServer: { register(value) { route = value; return () => {}; } },
    effect(factory) { return factory(); },
  };
  const service = {
    capabilities: async () => ({ wikimedia: { enabled: true } }),
    search: async () => ({ candidates: [] }),
    generate: async (request) => ({ status: "generated", subject: request.subject }),
  };
  registerVisualRpc(ctx, service);
  return route;
}

async function call(route, endpoint, body, { headers = {}, method = "POST", address = "127.0.0.1", peer = { signal: new AbortController().signal } } = {}) {
  const bytes = Buffer.from(typeof body === "string" ? body : JSON.stringify(body));
  const req = Readable.from([bytes]);
  req.socket = { remoteAddress: address };
  req.method = method;
  req.url = `${VISUAL_RPC_CHANNEL}/${endpoint}`;
  req.headers = { "content-type": "application/json", host: "127.0.0.1:3080", ...headers };
  const res = new EventEmitter();
  res.writableEnded = false;
  res.destroyed = false;
  res.writeHead = (status, replyHeaders) => { res.status = status; res.headers = replyHeaders; };
  res.end = (text) => { res.body = text; res.writableEnded = true; };
  await route.handler(req, res, peer);
  return res;
}

test("visual RPC registers an exact authenticated prefix route", async () => {
  const route = harness();
  assert.equal(route.kind, "prefix");
  assert.equal(route.path, VISUAL_RPC_CHANNEL);
  const response = await call(route, "generate", { type: "client-request", rpcId: "id-1", method: "generate", payload: { subject: "Public story" } });
  assert.equal(response.status, 200);
  assert.equal(response.headers["cache-control"], "no-store");
  assert.deepEqual(JSON.parse(response.body), { type: "server-response", rpcId: "id-1", result: { ok: true, value: { status: "generated", subject: "Public story" } } });
});

test("Connection's authentication fence rejects requests before reading an RPC body", async () => {
  const route = harness();
  assert.equal(route.auth, "required");
  const response = await call(route, "generate", "not-json", { peer: null });
  assert.equal(response.status, 401);
  assert.equal(response.body, "unauthorized");
});

test("visual RPC rejects malformed and oversized requests without dispatching", async () => {
  const route = harness();
  assert.equal((await call(route, "generate", "bad json")).status, 400);
  assert.equal((await call(route, "generate", { nope: true })).status, 400);
  assert.equal((await call(route, "generate", { type: "client-request", rpcId: "id", method: "generate", payload: { subject: "public" } }, { headers: { "content-length": "32769" } })).status, 413);
  assert.equal((await call(route, "generate", { type: "client-request", rpcId: "id", method: "generate", payload: { subject: "public" } }, { headers: { "content-type": "text/plain" } })).status, 415);
  const mismatch = await call(route, "generate", { type: "client-request", rpcId: "id", method: "search", payload: {} });
  assert.equal(JSON.parse(mismatch.body).result.error.code, "gateway/bad-request");
});

test("visual requests use DSH 0.3 admission, retain the endpoint allow-list and stay local", async () => {
  const request = { type: "client-request", rpcId: "id", method: "capabilities", payload: {} };
  const route = harness();
  const response = await call(route, "capabilities", request);
  assert.equal(response.status, 200);
  assert.deepEqual(JSON.parse(response.body).result, { ok: true, value: { wikimedia: { enabled: true } } });
  assert.equal((await call(route, "unknown", "bad json")).status, 404);
  assert.equal((await call(route, "capabilities", request, { address: "192.0.2.1" })).status, 403);
  assert.equal((await call(route, "capabilities", request, { peer: { signal: AbortSignal.abort() } })).status, 401);
});
