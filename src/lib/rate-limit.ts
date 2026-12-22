/**
 * Lightweight in-memory sliding-window IP rate limiter.
 * Keeps memory bounded by pruning expired entries periodically.
 */
interface Bucket {
  timestamps: number[];
}

const DEFAULT_WINDOW_MS = 60_000;
const DEFAULT_MAX_REQUESTS = 10;
const MAX_TRACKED_KEYS = 5_000;

const buckets = new Map<string, Bucket>();
let lastPruneAt = Date.now();

function prune(now: number, windowMs: number): void {
  if (now - lastPruneAt < windowMs && buckets.size < MAX_TRACKED_KEYS) {
    return;
  }
  lastPruneAt = now;
  const cutoff = now - windowMs;
  for (const [key, bucket] of buckets) {
    const kept = bucket.timestamps.filter((t) => t > cutoff);
    if (kept.length === 0) {
      buckets.delete(key);
    } else {
      bucket.timestamps = kept;
    }
  }
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

export function checkRateLimit(
  key: string,
  options: { max?: number; windowMs?: number } = {}
): RateLimitResult {
  const max = options.max ?? DEFAULT_MAX_REQUESTS;
  const windowMs = options.windowMs ?? DEFAULT_WINDOW_MS;
  const now = Date.now();
  const cutoff = now - windowMs;

  prune(now, windowMs);

  let bucket = buckets.get(key);
  if (!bucket) {
    bucket = { timestamps: [] };
    buckets.set(key, bucket);
  }

  bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);

  if (bucket.timestamps.length >= max) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + windowMs - now) / 1000)
    );
    return { allowed: false, retryAfterSeconds };
  }

  bucket.timestamps.push(now);
  return { allowed: true, retryAfterSeconds: 0 };
}
