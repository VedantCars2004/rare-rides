import test from "node:test";
import assert from "node:assert/strict";
import {
  loadLeague,
  driverTag,
  friendId,
  FriendError,
  MAX_FRIENDS,
} from "../lib/league.ts";
const profile = (id, name, points = 0) => ({ id, name, points, spots: 0 });
test("only the viewer and explicitly added friends are read and ranked", async () => {
  const calls = [];
  const rows = await loadLeague("me", {
    friendIds: async (owner) => {
      assert.equal(owner, "me");
      return ["friend"];
    },
    profiles: async (ids) => {
      calls.push(ids);
      return [
        profile("stranger", "Stranger", 999),
        profile("friend", "Friend", 25),
        profile("me", "Me", 4),
      ];
    },
  });
  assert.deepEqual(calls, [["me", "friend"]]);
  assert.deepEqual(
    rows.map((row) => [row.id, row.isYou]),
    [
      ["friend", false],
      ["me", true],
    ],
  );
  assert.ok(!rows.some((row) => row.id === "stranger"));
});
test("a new player with no friends sees their own zero-XP identity", async () => {
  const rows = await loadLeague("me", {
    friendIds: async () => [],
    profiles: async (ids) => {
      assert.deepEqual(ids, ["me"]);
      return [profile("me", "Me")];
    },
  });
  assert.deepEqual(rows, [{ ...profile("me", "Me"), isYou: true }]);
});
test("friend lists are directional and removal excludes a previously added driver", async () => {
  const memberships = { me: ["friend"], friend: [], fan: ["me"] };
  const profiles = [
    profile("me", "Me"),
    profile("friend", "Friend", 25),
    profile("fan", "Fan", 100),
  ];
  const store = {
    friendIds: async (owner) => memberships[owner],
    profiles: async (ids) => profiles.filter((p) => ids.includes(p.id)),
  };
  assert.deepEqual(
    (await loadLeague("me", store)).map((p) => p.id),
    ["friend", "me"],
  );
  assert.deepEqual(
    (await loadLeague("friend", store)).map((p) => p.id),
    ["friend"],
  );
  memberships.me = [];
  assert.deepEqual(
    (await loadLeague("me", store)).map((p) => p.id),
    ["me"],
  );
});
test("stable friend IDs survive renames, omit missing identities, and sort ties deterministically", async () => {
  const rows = await loadLeague("me", {
    friendIds: async () => [
      "friend",
      "unconfigured",
      "deleted",
      "me",
      "friend",
    ],
    profiles: async (ids) => {
      assert.deepEqual(ids, ["me", "friend", "unconfigured", "deleted"]);
      return [
        profile("me", "Zulu", 25),
        profile("friend", "Renamed_Driver", 25),
        profile("unconfigured", "", 999),
      ];
    },
  });
  assert.deepEqual(
    rows.map((p) => p.name),
    ["Renamed_Driver", "Zulu"],
  );
  assert.equal(rows[1].isYou, true);
});
test("friend tag lookup is exact, case insensitive, and never accepts a query or path", () => {
  assert.equal(driverTag("  Road_Runner  "), "road_runner");
  for (const value of [
    null,
    {},
    "",
    "ab",
    "a".repeat(21),
    "name*",
    "user@example.test",
    "../profiles",
    "two names",
  ])
    assert.throws(
      () => driverTag(value),
      (e) => e instanceof FriendError && e.status === 400,
    );
  assert.equal(friendId("valid-uid_123"), "valid-uid_123");
  for (const value of [
    null,
    "",
    {},
    "../another-user",
    "uid/friends/other",
    "a".repeat(129),
  ])
    assert.throws(() => friendId(value));
});
test("profile reads remain bounded to the owner and at most 100 friends", async () => {
  await loadLeague("me", {
    friendIds: async () => Array.from({ length: 110 }, (_, i) => `friend-${i}`),
    profiles: async (ids) => {
      assert.equal(ids.length, MAX_FRIENDS + 1);
      assert.equal(ids[0], "me");
      return [];
    },
  });
});
