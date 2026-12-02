import type { ApiLevel } from '../api/types';

/**
 * Per-level create-post limits. The account level comes from GET /user/me
 * (`data.level`: "Basic" | "Creator" | "Influencer"). The backend enforces
 * these too — Basic is capped at 160 characters and 1 image, and every account
 * is limited to "either images or a video, not both" — so the compose screen
 * mirrors them client-side to keep the rules clear and fail before the request.
 *
 * Since 2026-12-02 photo and video posts are open to every level, Basic
 * included (verified live on a Basic account: 1 image ✓, 2 images → 422
 * "must not have more than 1 items", a video ✓, 161+ chars → 422). The
 * table below is only the fallback: `withServerMedia` lets `GET /user/levels`
 * (`media.images.max`, `media.video.allowed`) override the media caps, so the
 * next change to what a level may attach needs no app release.
 */

export type UserLevel = 'Basic' | 'Creator' | 'Influencer';

export type PostLimits = {
  level: UserLevel;
  /** Max characters in the body; `Infinity` for unlimited tiers. */
  maxChars: number;
  /** Max images per post (0 = images not allowed on this tier). */
  maxImages: number;
  /** Max videos per post (0 = video not allowed on this tier). */
  maxVideos: number;
  /** Longest video the picker should offer, in seconds (undefined = no cap). */
  maxVideoSeconds?: number;
  /** One-line summary of what this tier can attach, for the compose banner. */
  mediaSummary: string;
};

const LIMITS: Record<UserLevel, PostLimits> = {
  Basic: {
    level: 'Basic',
    maxChars: 160,
    maxImages: 1,
    maxVideos: 1,
    mediaSummary: 'Up to 160 characters with 1 photo or 1 video',
  },
  Creator: {
    level: 'Creator',
    maxChars: Infinity,
    maxImages: 1,
    maxVideos: 1,
    mediaSummary: 'Unlimited text with 1 photo or 1 video',
  },
  Influencer: {
    level: 'Influencer',
    maxChars: Infinity,
    maxImages: 4,
    maxVideos: 1,
    mediaSummary: 'Unlimited text with up to 4 photos or 1 video',
  },
};

/** Resolve the post limits for a level string; unknown/missing → Basic (safest). */
export function limitsFor(level: string | undefined | null): PostLimits {
  if (level && level in LIMITS) return LIMITS[level as UserLevel];
  return LIMITS.Basic;
}

function plural(n: number, word: string) {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

/**
 * Apply the server's media rules for this level (`GET /user/levels`) over the
 * static table. Only the media caps come from the server — the character cap
 * isn't in that payload.
 */
export function withServerMedia(limits: PostLimits, level: ApiLevel | undefined): PostLimits {
  const media = level?.media;
  if (!media) return limits;
  const maxImages = media.images?.allowed ? Math.max(0, media.images.max ?? 0) : 0;
  const maxVideos = media.video?.allowed ? 1 : 0;
  const maxVideoSeconds =
    maxVideos && media.video.max_seconds > 0 ? media.video.max_seconds : undefined;

  const text = Number.isFinite(limits.maxChars)
    ? `Up to ${limits.maxChars} characters`
    : 'Unlimited text';
  const attach = [
    maxImages > 0 ? (maxImages === 1 ? '1 photo' : `up to ${plural(maxImages, 'photo')}`) : null,
    maxVideos > 0 ? '1 video' : null,
  ].filter(Boolean);
  const mediaSummary = attach.length ? `${text} with ${attach.join(' or ')}` : `${text}, text only`;

  return { ...limits, maxImages, maxVideos, maxVideoSeconds, mediaSummary };
}
