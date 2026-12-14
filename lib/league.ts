import type { Driver } from "./game";

export const MAX_FRIENDS = 100;
export type LeagueProfile = Driver & { id: string };
export type LeagueDriver = LeagueProfile & { isYou: boolean };
export type LeagueStore = {
  friendIds: (ownerId: string) => Promise<string[]>;
  profiles: (ids: string[]) => Promise<LeagueProfile[]>;
};

// Friend lists are directional. A friend adding you never expands your board.
// Only read the viewer and the profiles explicitly saved on their own list.
export async function loadLeague(
  ownerId: string,
  store: LeagueStore,
): Promise<LeagueDriver[]> {
  const friends = await store.friendIds(ownerId);
  const allowed = new Set([
    ownerId,
    ...friends.filter((id) => id !== ownerId).slice(0, MAX_FRIENDS),
  ]);
  const profiles = await store.profiles([...allowed]);
  return profiles
    .filter((profile) => allowed.has(profile.id) && !!profile.name)
    .map((profile) => ({ ...profile, isYou: profile.id === ownerId }))
    .sort(
      (a, b) =>
        b.points - a.points ||
        a.name.localeCompare(b.name) ||
        a.id.localeCompare(b.id),
    );
}

export class FriendError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}
export function driverTag(value: unknown) {
  if (typeof value !== "string" || !/^[A-Za-z0-9_]{3,20}$/.test(value.trim()))
    throw new FriendError(
      "Enter an exact Driver Tag: 3–20 letters, numbers, or underscores.",
      400,
    );
  return value.trim().toLowerCase();
}
export function friendId(value: unknown) {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(value))
    throw new FriendError("Choose a driver from your friend list.", 400);
  return value;
}
