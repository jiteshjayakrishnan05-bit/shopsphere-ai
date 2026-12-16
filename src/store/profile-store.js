import { createPersistedStore } from "./create-persisted-store";
import { STORAGE_KEYS } from "@/lib/constants";

/** Profile photos must be small, safe image types (SVG is excluded on purpose). */
export const AVATAR_TYPES = ["image/png", "image/jpeg", "image/webp"];
export const AVATAR_MAX_BYTES = 150 * 1024;

/**
 * Edits a customer makes to their profile, kept locally per user id and layered over the sign-in record.
 * The photo is stored as a data URL in this browser only.
 * @typedef {{name?: string, phone?: string, avatar?: string|null}} ProfileOverride
 */
export const useProfileStore = createPersistedStore(
  STORAGE_KEYS.profiles,
  (set) => ({
    /** @type {Record<string, ProfileOverride>} */
    profiles: {},
    saveProfile: (userId, fields) =>
      set((s) => ({ profiles: { ...s.profiles, [String(userId)]: { ...s.profiles[String(userId)], ...fields } } })),
  }),
  { version: 1 },
);
