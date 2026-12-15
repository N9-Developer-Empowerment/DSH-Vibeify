import { registerLocalRpc } from "./local-rpc.js";

const VISUAL_RPC_CHANNEL = "/dsh-visuals";
const ENDPOINTS = new Set(["capabilities", "search", "generate"]);

function error(code, message) {
  return { ok: false, error: { code, message, details: {} } };
}

async function dispatch(service, endpoint, payload, signal) {
  try {
    if (endpoint === "capabilities") {
      if (payload !== null && (typeof payload !== "object" || Array.isArray(payload) || Object.keys(payload).length > 0)) {
        return error("invalid-request", "The visual capability request was invalid.");
      }
      return { ok: true, value: await service.capabilities() };
    }
    if (endpoint === "search") return { ok: true, value: await service.search(payload, signal) };
    if (endpoint === "generate") return { ok: true, value: await service.generate(payload) };
    return error("not-found", "Unknown visual-source action.");
  } catch (cause) {
    if (cause instanceof TypeError) return error("invalid-request", "The public visual brief was invalid.");
    return error("visual-search-failed", "The visual service is unavailable. VIBE kept its local fallback.");
  }
}

export function registerVisualRpc(ctx, service) {
  registerLocalRpc(ctx, VISUAL_RPC_CHANNEL,
    (endpoint, payload, signal) => dispatch(service, endpoint, payload, signal),
    { endpoints: ENDPOINTS });
}

export { VISUAL_RPC_CHANNEL };
