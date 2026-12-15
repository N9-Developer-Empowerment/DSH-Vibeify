import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export function localDshUrl(log, port) {
  const base = `http://127.0.0.1:${Number(port)}/`;
  const candidates = String(log).match(/http:\/\/127\.0\.0\.1:\d+\/\?token=[A-Za-z0-9_-]+/g) || [];
  return candidates.filter((url) => new URL(url).origin === new URL(base).origin).at(-1) || base;
}

// Opt in during release testing only. A working root page can mask a broken
// plugin API. Keep all authentication within this same loopback session.
async function checkServices(origin, cookie, mode) {
  if (!cookie || !['experience', 'chatgpt'].includes(mode)) return { ready: false, status: null };
  const requests = ['/vibeify-updates/check', '/dsh-visuals/capabilities'];
  if (mode === 'chatgpt') requests.push('/vibeify-codex-models/status');
  for (const path of requests) {
    const rpcId = randomUUID();
    const method = path.split('/').at(-1);
    const response = await fetch(origin + path, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(20000),
      headers: { cookie, origin, 'content-type': 'application/json' },
      body: JSON.stringify({ type: 'client-request', rpcId, method, payload: {} }),
    });
    const body = await response.json().catch(() => null);
    if (!response.ok || !response.headers.get('cache-control')?.includes('no-store')
      || body?.type !== 'server-response' || body.rpcId !== rpcId || body.result?.ok !== true) {
      return { ready: false, status: response.status, failedRoute: path };
    }
  }
  return { ready: true, status: 200 };
}

export async function dshReadiness(port, logFile, startupLog, serviceMode) {
  const log = startupLog ?? (logFile ? await readFile(logFile, 'utf8').catch(() => '') : '');
  const url = localDshUrl(log, port);
  try {
    let cookies = '';
    let response = await fetch(url, { signal: AbortSignal.timeout(1500), redirect: 'manual' });
    if (response.status === 303) {
      const destination = new URL(response.headers.get('location') || '/', url);
      cookies = response.headers.getSetCookie().map((value) => value.split(';')[0]).join('; ');
      await response.body?.cancel();
      if (destination.origin !== new URL(url).origin || !cookies) return { ready: false, status: 303, url };
      response = await fetch(destination, { headers: { cookie: cookies }, signal: AbortSignal.timeout(1500), redirect: 'manual' });
    }
    await response.body?.cancel();
    if (response.status === 200 && serviceMode !== undefined) {
      return { ...await checkServices(new URL(url).origin, cookies, serviceMode), url };
    }
    return { ready: response.status === 200, status: response.status, url };
  } catch { return { ready: false, status: null, url }; }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [action, port = '3080', logFile, mode] = process.argv.slice(2);
  if (!['check', 'url', 'services'].includes(action) || (action === 'services' && !['experience', 'chatgpt'].includes(mode))) {
    throw new Error('Usage: dsh-web-readiness.mjs check|url <port> <server-log> or services <port> <server-log> experience|chatgpt');
  }
  const result = await dshReadiness(port, logFile, undefined, action === 'services' ? mode : undefined);
  if (action === 'url') process.stdout.write(result.url);
  else {
    if (action === 'services') {
      if (result.ready) console.log('Vibeify services passed for ' + mode + '.');
      else console.error('Vibeify check failed at ' + (result.failedRoute ?? 'DSH session') + '.');
    }
    process.exitCode = result.ready ? 0 : 1;
  }
}
