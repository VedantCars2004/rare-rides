import test from "node:test";
import assert from "node:assert/strict";
import {
  progression,
  tierFor,
  achievements,
  collectionStats,
  filterCars,
  spottedDate,
} from "../lib/game.ts";
const car = (
  id,
  rarity,
  make = "Porsche",
  createdAt = "2026-12-01T12:00:00Z",
) => ({
  id,
  make,
  model: `Model ${id}`,
  generation_or_years: "Generation 1",
  rarity,
  points: rarity ** 2,
  createdAt,
  why: "Test fixture",
});
test("level progression changes exactly at each threshold and uses increasing costs", () => {
  for (const [xp, level, next] of [
    [0, 1, 100],
    [99, 1, 100],
    [100, 2, 250],
    [249, 2, 250],
    [250, 3, 450],
    [449, 3, 450],
    [450, 4, 700],
    [700, 5, 1000],
  ]) {
    const p = progression(xp);
    assert.equal(p.level, level);
    assert.equal(p.next, next);
    assert.equal(p.remaining, next - xp);
    assert.ok(p.percent >= 0 && p.percent < 100);
  }
  assert.equal(progression(100).percent, 0);
  assert.equal(progression(-5).level, 1);
  assert.equal(progression(NaN).xp, 0);
  let previousCost = 0;
  for (let level = 1; level <= 200; level++) {
    const start = 25 * (level - 1) * (level + 2),
      p = progression(start),
      cost = p.next - p.start;
    assert.equal(p.level, level);
    assert.equal(p.percent, 0);
    assert.ok(cost > previousCost);
    previousCost = cost;
  }
});
test("rarity guide has unambiguous boundaries and legendary requires rarity 10", () => {
  assert.deepEqual(
    Array.from({ length: 10 }, (_, i) => tierFor(i + 1)),
    [
      "Common",
      "Common",
      "Uncommon",
      "Uncommon",
      "Uncommon",
      "Rare",
      "Rare",
      "Exotic",
      "Exotic",
      "Legendary",
    ],
  );
});
test("empty collection earns no achievements; nine is not legendary", () => {
  assert.ok(achievements([]).every((a) => !a.unlocked && a.current === 0));
  const items = [car("1", 9)];
  const awards = achievements(items);
  assert.equal(awards.find((a) => a.id === "first").unlocked, true);
  assert.equal(awards.find((a) => a.id === "rare").unlocked, true);
  assert.equal(awards.find((a) => a.id === "legend").unlocked, false);
  assert.equal(awards.find((a) => a.id === "scout").unlocked, false);
});
test("collection milestones derive from sightings and manufacturer identity ignores case", () => {
  const cars = [
    car("1", 10, "Porsche"),
    car("2", 2, "porsche"),
    car("3", 7, "Ferrari"),
    car("4", 2, "BMW"),
    car("5", 4, "Lexus"),
    car("6", 3, "Toyota"),
  ];
  assert.deepEqual(collectionStats(cars), {
    count: 6,
    legendary: 1,
    manufacturers: 5,
  });
  const awards = achievements(cars);
  assert.equal(awards.filter((a) => a.unlocked).length, 5);
  assert.equal(awards.find((a) => a.id === "builder").unlocked, false);
});
test("filters combine stored rarity with search and sorting does not mutate source", () => {
  const cars = [
    car("1", 6, "Toyota", "2026-12-01"),
    car("2", 10, "Ferrari", "2026-12-03"),
    car("3", 7, "BMW", "2026-12-02"),
  ];
  assert.deepEqual(
    filterCars(cars, "Rare", "rarity").map((c) => c.id),
    ["3", "1"],
  );
  assert.deepEqual(
    filterCars(cars, "All", "recent").map((c) => c.id),
    ["2", "3", "1"],
  );
  assert.deepEqual(
    filterCars(cars, "All", "xp").map((c) => c.id),
    ["2", "3", "1"],
  );
  assert.deepEqual(
    filterCars(cars, "All", "make").map((c) => c.id),
    ["3", "2", "1"],
  );
  assert.deepEqual(
    filterCars(cars, "Rare", "recent", " bMw ").map((c) => c.id),
    ["3"],
  );
  assert.deepEqual(filterCars(cars, "Legendary", "recent", "toyota"), []);
  assert.deepEqual(
    cars.map((c) => c.id),
    ["1", "2", "3"],
  );
});
test("unavailable spotting dates remain unavailable", () => {
  assert.equal(spottedDate(null), null);
  assert.equal(spottedDate("invalid"), null);
  assert.equal(spottedDate("2026-12-01T23:30:00Z"), "Dec 1, 2026");
});
