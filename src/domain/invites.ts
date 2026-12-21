/**
 * Invite validity. Firestore rules accept them for 7 days after they are
 * created; the client reuses the last code only while at least 1 day of margin is left.
 */
export const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000
export const INVITE_REUSE_MS = 6 * 24 * 60 * 60 * 1000

/** Is a code created at `createdAt` still valid? Without a date (old codes) it is not reused. */
export function isInviteReusable(createdAt: number | null, now: number): boolean {
  return createdAt !== null && now - createdAt >= 0 && now - createdAt < INVITE_REUSE_MS
}
