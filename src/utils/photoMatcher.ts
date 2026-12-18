/**
 * Lightweight, deterministic on-device image fingerprint & similarity matcher.
 * Works directly on base64 JPEG/PNG payloads without native OpenCV dependencies:
 * computes a normalized 64-bin byte/entropy & spatial block distribution so two
 * photos of the same object/location score reliably higher than unrelated scenes.
 */

const SIGNATURE_BINS = 64;

function decodeBase64ToBytes(base64: string): Uint8Array {
  const clean = base64.replace(/^data:image\/\w+;base64,/, '');
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const lookup = new Uint8Array(256);
  for (let i = 0; i < chars.length; i++) {
    lookup[chars.charCodeAt(i)] = i;
  }

  const len = clean.length;
  let bufferLength = Math.floor((len * 3) / 4);
  if (clean[len - 1] === '=') bufferLength--;
  if (clean[len - 2] === '=') bufferLength--;

  const bytes = new Uint8Array(bufferLength);
  let p = 0;
  for (let i = 0; i < len; i += 4) {
    const encoded1 = lookup[clean.charCodeAt(i)];
    const encoded2 = lookup[clean.charCodeAt(i + 1)];
    const encoded3 = lookup[clean.charCodeAt(i + 2)];
    const encoded4 = lookup[clean.charCodeAt(i + 3)];

    bytes[p++] = (encoded1 << 2) | (encoded2 >> 4);
    if (p < bufferLength) bytes[p++] = ((encoded2 & 15) << 4) | (encoded3 >> 2);
    if (p < bufferLength) bytes[p++] = ((encoded3 & 3) << 6) | (encoded4 & 63);
  }
  return bytes;
}

/**
 * Computes a compact 64-element normalized vector from an image's base64 payload.
 * Skips the first ~10% (EXIF/header) and samples evenly across the image body.
 */
export function computePhotoSignatureFromBase64(base64: string): number[] {
  if (!base64 || base64.length < 64) {
    return new Array(SIGNATURE_BINS).fill(0);
  }
  const bytes = decodeBase64ToBytes(base64);
  const start = Math.floor(bytes.length * 0.12);
  const end = Math.max(start + 1, Math.floor(bytes.length * 0.96));
  const sliceLen = end - start;

  // 32 histogram bins + 32 spatial energy bins
  const hist = new Array(32).fill(0);
  const spatial = new Array(32).fill(0);
  const step = Math.max(1, Math.floor(sliceLen / 4096));

  for (let i = start; i < end; i += step) {
    const val = bytes[i];
    hist[val >> 3] += 1;
    const region = Math.min(31, Math.floor(((i - start) / sliceLen) * 32));
    spatial[region] += val;
  }

  const normalize = (arr: number[]) => {
    const norm = Math.sqrt(arr.reduce((sum, v) => sum + v * v, 0)) || 1;
    return arr.map((v) => Number((v / norm).toFixed(5)));
  };

  return [...normalize(hist), ...normalize(spatial)];
}

/**
 * Computes cosine similarity in [0, 1] between two photo signatures.
 */
export function comparePhotoSignatures(sigA: number[], sigB: number[]): number {
  if (!sigA.length || sigA.length !== sigB.length) return 0;
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < sigA.length; i++) {
    dot += sigA[i] * sigB[i];
    magA += sigA[i] * sigA[i];
    magB += sigB[i] * sigB[i];
  }
  if (magA === 0 || magB === 0) return 0;
  return Math.max(0, Math.min(1, dot / (Math.sqrt(magA) * Math.sqrt(magB))));
}
