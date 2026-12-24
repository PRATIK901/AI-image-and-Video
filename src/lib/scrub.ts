// Removes secrets and personal data from error reports before they leave our servers or the
// browser (Sentry's beforeSend, web and render worker). Plain functions with no Next.js
// imports: the worker bundles this file too. What it removes:
//  - values of fields whose name sounds secret or personal (password, token, key, cookie,
//    authorization, signature, email, phone, …);
//  - inside any text: JSON web tokens (Supabase keys and sessions), "Bearer …", API keys
//    (sk-…, phs_…, fal / Resend style long keys), long hex secrets, email addresses, and the
//    values of secret-looking address parameters (?token=…, X-Amz-Signature=…).

export const FILTERED = "[Filtered]";

const secretField =
  /pass(word)?|secret|token|api[-_]?key|access[-_]?key|private[-_]?key|service[-_]?role|authorization|cookie|signature|credential|session|e-?mail|phone/i;

const textRules: [RegExp, string][] = [
  // JSON web tokens: header.payload.signature (Supabase anon / service keys, sessions)
  [/\beyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]{8,}/g, FILTERED],
  [/\b(Bearer|Basic)\s+[\w.~+/=-]{8,}/gi, `$1 ${FILTERED}`],
  // provider keys: sk-…, sk_live_…, phs_…, rk_…, re_… (Resend), whsec_…
  [/\b(sk|rk|re|phs|whsec)[-_][\w-]{12,}/g, FILTERED],
  // name=value pairs in addresses or logs whose name sounds secret
  [
    /\b((?:x-amz-)?(?:signature|credential|security-token)|token|access_token|refresh_token|api_?key|key|secret|password|code)=([^&\s"']+)/gi,
    `$1=${FILTERED}`,
  ],
  // long hex strings (WORKER_SECRET, CRON_SECRET style)
  [/\b[a-f0-9]{32,}\b/gi, FILTERED],
  // emails (the address must end in letters: "next@16.5.2" is a version, not an email)
  [/[\w.+-]+@[\w-]+(\.[\w-]+)*\.[a-z]{2,}\b/gi, FILTERED],
];

/** Fields of the report itself (ids that look like hex secrets): kept as they are. */
const keptFields = new Set([
  "event_id",
  "trace_id",
  "span_id",
  "parent_span_id",
  "debug_id",
  "code_id",
  "release",
  "dist",
]);

/** The text with every secret-looking part replaced by "[Filtered]". */
export function scrubText(text: string): string {
  return textRules.reduce(
    (result, [pattern, replacement]) => result.replace(pattern, replacement),
    text,
  );
}

/**
 * A copy of `value` with secret fields blanked and every text scrubbed (objects, arrays,
 * nested up to `depth` levels; deeper parts are dropped).
 */
export function scrubDeep<T>(value: T, depth = 12): T {
  return walk(value, depth) as T;
}

function walk(value: unknown, depth: number): unknown {
  if (typeof value === "string") return scrubText(value);
  if (value === null || typeof value !== "object") return value;
  if (depth <= 0) return FILTERED;
  if (Array.isArray(value)) return value.map((item) => walk(item, depth - 1));
  const copy: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value)) {
    if (keptFields.has(key)) copy[key] = item;
    else if (secretField.test(key) && item !== null && item !== undefined) copy[key] = FILTERED;
    else copy[key] = walk(item, depth - 1);
  }
  return copy;
}
