// supabase/functions/x402-scan/index.ts
// x402 v2 paywall in front of AIDYOR's existing scan function.
// Flow: no payment -> 402 (always) | payment -> validate input -> verify -> run scan -> settle (only if scan ok) -> 200 + PAYMENT-RESPONSE
// Deploy with "Verify JWT" OFF (agents have no Supabase JWT).
// Primary facilitator: Coinbase CDP (mainnet, Ed25519 API key). Fallback: PayAI (keyless) if CDP auth/availability fails.
// v5: facilitator fallback, real error passthrough (auth failure vs unavailable), failure logging.
// v6: Base Builder Code (ERC-8021) declaration via X402_BUILDER_CODE secret.

import {
  BUILDER_CODE,
  declareBuilderCodeExtension,
} from "npm:@x402/extensions@2.25.0/builder-code";

const env = (k: string, d = "") => Deno.env.get(k) ?? d;

const FACILITATOR = env("X402_FACILITATOR_URL", "https://x402.org/facilitator"); // testnet only default
// Fallback facilitator (no auth). Set X402_FALLBACK_FACILITATOR_URL=none to disable.
const FALLBACK_RAW = env("X402_FALLBACK_FACILITATOR_URL", "https://facilitator.payai.network");
const FALLBACK = FALLBACK_RAW.toLowerCase() === "none" || FALLBACK_RAW === FACILITATOR ? "" : FALLBACK_RAW;
const PAY_TO = env("X402_PAY_TO");
const NETWORK = env("X402_NETWORK", "eip155:84532"); // TESTNET default. Mainnet Base: eip155:8453
const ASSET = env("X402_ASSET", "0x036CbD53842c5426634e7929541eC2318f3dCF7e"); // Base Sepolia USDC
const PRICE_ATOMIC = env("X402_PRICE_ATOMIC", "50000"); // 6 decimals: 50000 = $0.05
const EIP712_NAME = env("X402_EIP712_NAME", "USDC"); // Base MAINNET USDC is "USD Coin" - set the secret!
const EIP712_VERSION = env("X402_EIP712_VERSION", "2");
const SCAN_FUNCTION = env("X402_SCAN_FUNCTION", "risk-orchestrator"); // verified: your real scan engine
const SUPABASE_URL = env("SUPABASE_URL");
const SERVICE_KEY = env("SUPABASE_SERVICE_ROLE_KEY");

// Public absolute URL of THIS function (must be absolute https for Bazaar)
const PUBLIC_URL = env("X402_PUBLIC_URL", `${SUPABASE_URL}/functions/v1/x402-scan`);
// Optional icon (PNG/JPG/WebP/GIF, NOT svg), absolute https URL
const ICON_URL = env("X402_ICON_URL");
// Base Builder Code (bc_...), public value
const APP_BUILDER_CODE = env("X402_BUILDER_CODE").trim();

// Coinbase CDP credentials (only needed for the CDP facilitator)
const CDP_KEY_ID = env("CDP_API_KEY_ID").trim();
const CDP_KEY_SECRET = env("CDP_API_KEY_SECRET").trim(); // Ed25519 secret (base64), NOT an ECDSA PEM
const CDP_HOST = "api.cdp.coinbase.com";

const CHAINS = new Set([
  "ethereum", "bsc", "solana", "polygon", "arbitrum",
  "base", "avalanche", "fantom", "optimism",
]);

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, payment-signature",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Expose-Headers": "PAYMENT-REQUIRED, PAYMENT-RESPONSE, EXTENSION-RESPONSES",
};

// ---- Bazaar discovery metadata (x402 v2 extension) ----
const EXAMPLE_ADDRESS = "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2"; // WETH on Ethereum
const DISCOVERY = {
  bazaar: {
    info: {
      input: {
        type: "http",
        method: "GET",
        queryParams: { address: EXAMPLE_ADDRESS, chain: "ethereum" },
      },
      output: { type: "json" },
    },
    schema: {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      type: "object",
      properties: {
        input: {
          type: "object",
          properties: {
            type: { type: "string", const: "http" },
            method: { type: "string", enum: ["GET", "HEAD", "DELETE"] },
            queryParams: {
              type: "object",
              properties: {
                address: {
                  type: "string",
                  description: "Token contract address (EVM 0x... or Solana base58 mint)",
                },
                chain: {
                  type: "string",
                  description: "Blockchain network of the token",
                  enum: [...CHAINS],
                },
              },
              required: ["address"],
            },
          },
          required: ["type"],
          additionalProperties: false,
        },
        output: {
          type: "object",
          properties: {
            type: { type: "string" },
            example: { type: "object" },
          },
          required: ["type"],
        },
      },
      required: ["input"],
    },
  },
};
// -------------------------------------------------------

// A missing or malformed code must never break the paywall.
function builderCodeExtension(): Record<string, unknown> {
  if (!APP_BUILDER_CODE) return {};
  try {
    return { [BUILDER_CODE]: declareBuilderCodeExtension(APP_BUILDER_CODE) };
  } catch (e) {
    console.error(`invalid X402_BUILDER_CODE: ${String(e)}`);
    return {};
  }
}
const EXTENSIONS = { ...DISCOVERY, ...builderCodeExtension() };

const b64 = (o: unknown) => btoa(JSON.stringify(o));

function b64url(input: Uint8Array | string): string {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : input;
  let s = "";
  bytes.forEach((x) => (s += String.fromCharCode(x)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// ---- Coinbase CDP JWT (EdDSA) ----
let cdpKey: CryptoKey | null = null;

async function getCdpKey(): Promise<CryptoKey> {
  if (cdpKey) return cdpKey;
  if (CDP_KEY_SECRET.includes("BEGIN")) {
    throw new Error("cdp_key_is_pem_use_ed25519_key");
  }
  const raw = Uint8Array.from(atob(CDP_KEY_SECRET), (c) => c.charCodeAt(0));
  const seed = raw.slice(0, 32); // first 32 bytes = private seed
  // PKCS8 wrapper for an Ed25519 private key (16-byte prefix + 32-byte seed)
  const prefix = new Uint8Array([
    0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06,
    0x03, 0x2b, 0x65, 0x70, 0x04, 0x22, 0x04, 0x20,
  ]);
  const pkcs8 = new Uint8Array(48);
  pkcs8.set(prefix, 0);
  pkcs8.set(seed, 16);
  cdpKey = await crypto.subtle.importKey("pkcs8", pkcs8, { name: "Ed25519" }, false, ["sign"]);
  return cdpKey;
}

async function cdpJwt(method: string, url: URL): Promise<string> {
  const key = await getCdpKey();
  const nonce = Array.from(crypto.getRandomValues(new Uint8Array(16)))
    .map((x) => x.toString(16).padStart(2, "0")).join("");
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: "EdDSA", typ: "JWT", kid: CDP_KEY_ID, nonce };
  const claims = {
    sub: CDP_KEY_ID,
    iss: "cdp",
    aud: ["cdp_service"],
    nbf: now,
    exp: now + 120,
    uri: `${method} ${url.hostname}${url.pathname}`,
  };
  const input = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(claims))}`;
  const sig = new Uint8Array(
    await crypto.subtle.sign({ name: "Ed25519" }, key, new TextEncoder().encode(input)),
  );
  return `${input}.${b64url(sig)}`;
}
// ---------------------------------

function json(body: unknown, status = 200, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...CORS, ...extra },
  });
}

function offerBody(error?: string) {
  return {
    x402Version: 2,
    ...(error ? { error } : {}),
    resource: {
      url: PUBLIC_URL,
      description:
        "Crypto token security scan. Takes a token contract address and chain and returns a JSON risk report covering honeypot, rug-pull and scam indicators. Supports Ethereum, BNB Chain, Solana, Polygon, Arbitrum, Base, Avalanche, Fantom and Optimism.",
      mimeType: "application/json",
      serviceName: "AIDYOR",
      tags: ["security", "crypto", "token", "honeypot", "rug-pull"],
      ...(ICON_URL ? { iconUrl: ICON_URL } : {}),
    },
    accepts: [{
      scheme: "exact",
      network: NETWORK,
      amount: PRICE_ATOMIC,
      asset: ASSET,
      payTo: PAY_TO,
      maxTimeoutSeconds: 60,
      extra: { name: EIP712_NAME, version: EIP712_VERSION },
    }],
    extensions: EXTENSIONS,
  };
}

function paymentRequired(error?: string) {
  const body = offerBody(error);
  return json(body, 402, { "PAYMENT-REQUIRED": b64(body) });
}

// ---- Facilitator client with fallback ----
type Path = "verify" | "settle";
type Via = "primary" | "fallback";

class FacilitatorError extends Error {
  path: Path;
  status: number; // 0 = network error / timeout / local signing failure
  host: string;
  constructor(path: Path, status: number, host: string, tag = "") {
    super(`facilitator_${path}_${status}${tag ? `_${tag}` : ""}`);
    this.path = path;
    this.status = status;
    this.host = host;
  }
}

async function callFacilitator(
  base: string,
  path: Path,
  payload: unknown,
  requirements: unknown,
): Promise<any> {
  const url = new URL(`${base}/${path}`);
  const headers: Record<string, string> = { "Content-Type": "application/json" };

  if (url.hostname === CDP_HOST) {
    try {
      headers.Authorization = `Bearer ${await cdpJwt("POST", url)}`;
    } catch (e) {
      // Bad/missing key material: treat like an auth failure so fallback can kick in
      console.error(`cdp jwt build failed (${path}): ${String(e)}`);
      throw new FacilitatorError(path, 401, url.hostname, "jwt_build");
    }
  }

  let r: Response;
  try {
    r = await fetch(url, {
      method: "POST",
      headers,
      signal: AbortSignal.timeout(path === "settle" ? 25000 : 12000),
      body: JSON.stringify({
        x402Version: 2,
        paymentPayload: payload,
        paymentRequirements: requirements,
      }),
    });
  } catch (e) {
    console.error(`facilitator ${path} network error host=${url.hostname}: ${String(e)}`);
    throw new FacilitatorError(path, 0, url.hostname, "network");
  }

  if (!r.ok) {
    const body = (await r.text()).slice(0, 300);
    console.error(
      `facilitator ${path} ${r.status} host=${url.hostname} keyId=${CDP_KEY_ID.slice(0, 8)}…: ${body}`,
    );
    throw new FacilitatorError(path, r.status, url.hostname);
  }
  return await r.json();
}

// verify: fall back on auth failure, rate limit, 5xx, network error.
// settle: fall back ONLY on 401/403 (nothing was submitted on-chain), never on 5xx/timeouts
//         (the primary may have already broadcast the transfer; a second attempt could double-handle it).
function canFallback(e: FacilitatorError): boolean {
  if (e.path === "verify") {
    return e.status === 0 || e.status === 401 || e.status === 403 || e.status === 429 || e.status >= 500;
  }
  return e.status === 401 || e.status === 403;
}

async function facilitator(
  path: Path,
  payload: unknown,
  requirements: unknown,
  prefer: Via,
): Promise<{ data: any; via: Via }> {
  if (prefer === "fallback" && FALLBACK) {
    return { data: await callFacilitator(FALLBACK, path, payload, requirements), via: "fallback" };
  }
  try {
    return { data: await callFacilitator(FACILITATOR, path, payload, requirements), via: "primary" };
  } catch (e) {
    if (e instanceof FacilitatorError && FALLBACK && canFallback(e)) {
      console.warn(`facilitator ${path}: primary failed (${e.message}), trying fallback ${FALLBACK}`);
      return { data: await callFacilitator(FALLBACK, path, payload, requirements), via: "fallback" };
    }
    throw e;
  }
}

function facilitatorFailure(e: unknown, stage: "verify" | "settle") {
  if (e instanceof FacilitatorError) {
    const auth = e.status === 401 || e.status === 403;
    return json(
      {
        error: auth ? "facilitator_auth_failed" : `${stage === "verify" ? "facilitator" : "settlement"}_unavailable`,
        stage,
        upstream_status: e.status,
        upstream_host: e.host,
      },
      502,
    );
  }
  return json({ error: `${stage === "verify" ? "facilitator" : "settlement"}_unavailable`, stage }, 502);
}
// -----------------------------------------

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (!PAY_TO) return json({ error: "server_not_configured" }, 500);

  // Safety: never run mainnet against the testnet-only facilitator
  if (NETWORK === "eip155:8453" && FACILITATOR.includes("x402.org")) {
    return json({ error: "server_misconfigured_network_facilitator" }, 500);
  }
  if (FACILITATOR.includes(CDP_HOST) && (!CDP_KEY_ID || !CDP_KEY_SECRET)) {
    return json({ error: "server_misconfigured_cdp_keys" }, 500);
  }

  // 1) No payment header -> ALWAYS 402 (agents and Bazaar must see the paywall even without input)
  const header = req.headers.get("payment-signature");
  if (!header) return paymentRequired();

  // 2) Validate input BEFORE verifying/settling (invalid input is never charged)
  const u = new URL(req.url);
  let address = u.searchParams.get("address") ?? "";
  let chain = (u.searchParams.get("chain") ?? "").toLowerCase();
  if (req.method === "POST") {
    try {
      const b = await req.json();
      address = b.address ?? address;
      chain = String(b.chain ?? chain).toLowerCase();
    } catch { /* fall through to validation */ }
  }
  address = address.trim();
  const validAddr = /^0x[a-fA-F0-9]{40}$/.test(address) ||
    /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address);
  if (!validAddr || (chain && !CHAINS.has(chain))) {
    return json({ error: "invalid_input", supported_chains: [...CHAINS] }, 400);
  }

  let payload: unknown;
  try {
    payload = JSON.parse(atob(header));
  } catch {
    return paymentRequired("invalid_payment_header");
  }
  const reqs = offerBody().accepts[0];

  // 3) Verify (read-only, nothing charged yet)
  let via: Via = "primary";
  try {
    const v = await facilitator("verify", payload, reqs, "primary");
    via = v.via;
    if (!v.data.isValid) return paymentRequired(v.data.invalidReason ?? "invalid_payment");
  } catch (e) {
    return facilitatorFailure(e, "verify");
  }

  // 4) Run the real scan. If it fails we do NOT settle -> buyer is not charged.
  let scan: Response;
  try {
    scan = await fetch(`${SUPABASE_URL}/functions/v1/${SCAN_FUNCTION}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${SERVICE_KEY}`,
      },
      body: JSON.stringify({ address, network: chain || undefined }), // risk-orchestrator takes {address, network}
    });
  } catch {
    return json({ error: "scan_unavailable" }, 502);
  }
  if (scan.status === 404) return json({ error: "token_not_found" }, 404); // not charged
  if (scan.status === 400) return json({ error: "invalid_address" }, 400); // not charged
  if (!scan.ok) return json({ error: "scan_failed", status: scan.status }, 502);
  const result = await scan.json();

  // 5) Settle on-chain (same facilitator that verified), then return result + receipt
  try {
    const s = await facilitator("settle", payload, reqs, via);
    if (!s.data.success) return paymentRequired(s.data.errorReason ?? "settlement_failed");
    return json(result, 200, { "PAYMENT-RESPONSE": b64(s.data) });
  } catch (e) {
    return facilitatorFailure(e, "settle");
  }
});
