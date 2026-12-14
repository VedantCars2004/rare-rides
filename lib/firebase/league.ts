import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { firestore } from "./admin";
import { FriendError, MAX_FRIENDS, loadLeague } from "../league";

export async function getLeague(ownerId: string) {
  const db = firestore();
  return loadLeague(ownerId, {
    friendIds: async (uid) => {
      const friends = await db
        .collection("profiles")
        .doc(uid)
        .collection("friends")
        .limit(MAX_FRIENDS)
        .get();
      return friends.docs.map((friend) => friend.id);
    },
    profiles: async (ids) => {
      const profiles = await db.getAll(
        ...ids.map((id) => db.collection("profiles").doc(id)),
      );
      return profiles
        .filter((profile) => profile.exists)
        .map((profile) => {
          const data = profile.data()!;
          return {
            id: profile.id,
            name: data.displayName || "",
            points: data.points || 0,
            spots: data.spots || 0,
          };
        });
    },
  });
}

export async function addFriend(ownerId: string, nameLower: string) {
  const db = firestore();
  const owner = db.collection("profiles").doc(ownerId);
  await db.runTransaction(async (tx) => {
    const name = await tx.get(db.collection("displayNames").doc(nameLower));
    const targetId = name.data()?.uid;
    if (!name.exists || typeof targetId !== "string")
      throw new FriendError(
        "No driver found with that tag. Ask your friend for their exact Driver Tag.",
        404,
      );
    if (targetId === ownerId)
      throw new FriendError(
        "You’re already on your own leaderboard. Add a friend’s Driver Tag.",
        400,
      );
    const target = db.collection("profiles").doc(targetId);
    const membership = owner.collection("friends").doc(targetId);
    const [current, driver, existing] = await Promise.all([
      tx.get(owner),
      tx.get(target),
      tx.get(membership),
    ]);
    if (!current.data()?.displayName)
      throw new FriendError(
        "Choose your own Driver Tag on your profile first.",
        400,
      );
    if (!driver.data()?.displayName)
      throw new FriendError("That driver is no longer available.", 404);
    if (existing.exists) return;
    const friends = await tx.get(
      owner.collection("friends").limit(MAX_FRIENDS),
    );
    if (friends.size >= MAX_FRIENDS)
      throw new FriendError(
        "Your board has 100 friends. Remove a driver before adding another.",
        400,
      );
    // Save stable account IDs so a Driver Tag change keeps the friendship.
    tx.create(membership, { createdAt: FieldValue.serverTimestamp() });
  });
}

export async function removeFriend(ownerId: string, targetId: string) {
  if (ownerId === targetId)
    throw new FriendError(
      "Your own driver always stays on your leaderboard.",
      400,
    );
  // The owner comes only from the authenticated session, never request input.
  await firestore()
    .collection("profiles")
    .doc(ownerId)
    .collection("friends")
    .doc(targetId)
    .delete();
}
