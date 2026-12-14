export type Tier = "Common" | "Uncommon" | "Rare" | "Exotic" | "Legendary";
export const TIERS: Tier[] = [
  "Common",
  "Uncommon",
  "Rare",
  "Exotic",
  "Legendary",
];
export type Car = {
  id: string;
  make: string;
  model: string;
  generation_or_years: string;
  rarity: number;
  points: number;
  why: string;
  createdAt?: string | null;
  url?: string | null;
};
export type Garage = {
  displayName: string;
  spots: Car[];
  points: number;
  totalSpots: number;
  joinedAt?: string | null;
};
export type Driver = { name: string; points: number; spots: number };
export function tierFor(rarity: number): Tier {
  return rarity === 10
    ? "Legendary"
    : rarity >= 8
      ? "Exotic"
      : rarity >= 6
        ? "Rare"
        : rarity >= 3
          ? "Uncommon"
          : "Common";
}
// Thresholds: 0, 100, 250, 450, 700... Each next level costs 50 XP more.
export function progression(total: number) {
  const xp = Number.isFinite(total) ? Math.max(0, Math.floor(total)) : 0;
  const completed = Math.floor((-3 + Math.sqrt(9 + 0.16 * xp)) / 2);
  const start = 25 * completed * (completed + 3);
  const next = 25 * (completed + 1) * (completed + 4);
  return {
    level: completed + 1,
    xp,
    start,
    next,
    remaining: next - xp,
    percent: Math.min(100, ((xp - start) / (next - start)) * 100),
  };
}
export function collectionStats(cars: Car[]) {
  return {
    count: cars.length,
    legendary: cars.filter((c) => c.rarity === 10).length,
    manufacturers: new Set(cars.map((c) => c.make.trim().toLowerCase())).size,
  };
}
export function achievements(cars: Car[]) {
  const stats = collectionStats(cars);
  return [
    {
      id: "first",
      name: "First Spot",
      description: "Collect your first car.",
      current: stats.count,
      target: 1,
    },
    {
      id: "scout",
      name: "Street Scout",
      description: "Collect 5 unique cars.",
      current: stats.count,
      target: 5,
    },
    {
      id: "builder",
      name: "Garage Builder",
      description: "Collect 10 unique cars.",
      current: stats.count,
      target: 10,
    },
    {
      id: "rare",
      name: "Rare Hunter",
      description: "Discover a rarity 7+ car.",
      current: cars.some((c) => c.rarity >= 7) ? 1 : 0,
      target: 1,
    },
    {
      id: "legend",
      name: "Legendary Hunter",
      description: "Discover a rarity 10 car.",
      current: stats.legendary,
      target: 1,
    },
    {
      id: "brands",
      name: "Brand Explorer",
      description: "Collect 5 manufacturers.",
      current: stats.manufacturers,
      target: 5,
    },
  ].map((a) => ({ ...a, unlocked: a.current >= a.target }));
}
export type SortOrder = "recent" | "rarity" | "xp" | "make";
export function filterCars(
  cars: Car[],
  tier: Tier | "All",
  sort: SortOrder,
  query = "",
) {
  const filtered = cars.filter(
    (c) =>
      (tier === "All" || tierFor(c.rarity) === tier) &&
      `${c.make} ${c.model}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return [...filtered].sort((a, b) =>
    sort === "rarity"
      ? b.rarity - a.rarity
      : sort === "xp"
        ? b.points - a.points
        : sort === "make"
          ? a.make.localeCompare(b.make) || a.model.localeCompare(b.model)
          : (Date.parse(b.createdAt || "") || 0) -
            (Date.parse(a.createdAt || "") || 0),
  );
}
export function initials(name: string) {
  return (
    name
      .split(/[_\s]+/)
      .map((s) => s[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "RR"
  );
}
export const formatNumber = (value: number) => value.toLocaleString("en-US");
export function spottedDate(date?: string | null) {
  return date && Number.isFinite(Date.parse(date))
    ? new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(date))
    : null;
}
