import test from "node:test";
import assert from "node:assert/strict";
import { registerLocalRpc } from "./local-rpc.js";
import { rpcHarness, callRpc } from "./rpc-test-harness.js";

test("local RPC requires the DSH 0.3 web server to admit a live peer before reading a body", async () => {
  const h = rpcHarness();
  let calls = 0;
  registerLocalRpc(h.ctx, "/test", async () => { calls++; return { ok: true }; });
  assert.equal(h.route.auth, "required");
  for (const peer of [undefined, null, {}, { signal: AbortSignal.abort() }]) {
    const response = await callRpc(h.route, "read", {}, { peer, body: "not JSON" });
    assert.equal(response.status, 401);
    assert.equal(response.headers["cache-control"], "no-store");
  }
  const remote = await callRpc(h.route, "read", {}, { address: "192.0.2.1", body: "not JSON" });
  assert.equal(remote.status, 403);
  assert.equal(calls, 0);
  for (const address of ["::1", "127.0.0.1", "::ffff:127.0.0.1"]) {
    assert.equal((await callRpc(h.route, "read", {}, { address })).status, 200);
  }
  assert.equal(calls, 3);
});

test("a disconnected DSH peer cancels in-flight local work", async () => {
  const h = rpcHarness();
  const peer = new AbortController();
  let received;
  registerLocalRpc(h.ctx, "/test", async (_endpoint, _payload, signal) => {
    received = signal;
    peer.abort();
    return { ok: true };
  });
  await callRpc(h.route, "read", {}, { peer });
  assert.equal(received.aborted, true);
});

test("local RPC bounds and validates requests, retains envelope and hides diagnostics", async () => {
  const h = rpcHarness(); let calls = 0;
  registerLocalRpc(h.ctx, "/test", async () => { calls++; return { ok: true, value: "ready" }; });
  const good = await callRpc(h.route, "read", {});
  assert.equal(good.status, 200); assert.equal(good.headers["cache-control"], "no-store");
  assert.equal(JSON.parse(good.body).rpcId, "test"); assert.equal(calls, 1);
  for (const [options, status] of [ [{body:"invalid"},400], [{body:"{}"},400], [{headers:{"content-type":"text/plain"}},415], [{headers:{"content-length":"32769"}},413], [{body:"x".repeat(32769)},413], [{method:"GET"},404] ]) {
    assert.equal((await callRpc(h.route, "read", {}, options)).status, status);
  }
  const mismatch = await callRpc(h.route, "read", {}, { endpointMethod: "save" });
  assert.equal(mismatch.result.error.code, "gateway/bad-request"); assert.equal(calls, 1);
  const failing = rpcHarness();
  registerLocalRpc(failing.ctx, "/test", async () => { throw Error("SECRET diagnostics"); });
  const failure = await callRpc(failing.route, "read", {});
  assert.equal(failure.status, 500); assert.doesNotMatch(failure.body, /SECRET/);
});
