import "server-only";
import { createSign } from "node:crypto";

const b64url = (s: string | Buffer) => Buffer.from(s).toString("base64url");

/**
 * Mux signed playback token (RS256 JWT). Paid episodes use a signed playback
 * policy, so a copied URL stops working after `ttlSec`.
 * https://docs.mux.com/guides/secure-video-playback
 */
function muxToken(playbackId: string, ttlSec: number) {
  const kid = process.env.MUX_SIGNING_KEY_ID;
  const key = process.env.MUX_SIGNING_PRIVATE_KEY;
  if (!kid || !key) throw new Error("MUX_SIGNING_KEY_ID and MUX_SIGNING_PRIVATE_KEY are required for Mux episodes");
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT", kid }));
  const body = b64url(JSON.stringify({ sub: playbackId, aud: "v", exp: Math.floor(Date.now() / 1000) + ttlSec }));
  const sig = createSign("RSA-SHA256").update(`${header}.${body}`).sign(Buffer.from(key, "base64").toString("utf8"));
  return `${header}.${body}.${b64url(sig)}`;
}

/**
 * The playback URL of an episode. Call this only after the entitlement check.
 * A plain `videoUrl` is not signed, so production allows it only for free
 * episodes (adminSetEpisodeVideo checks this).
 */
export function playbackUrl(ep: { muxPlaybackId: string | null; videoUrl: string | null }): string | null {
  if (ep.muxPlaybackId) return `https://stream.mux.com/${ep.muxPlaybackId}.m3u8?token=${muxToken(ep.muxPlaybackId, 6 * 3600)}`;
  return ep.videoUrl;
}
