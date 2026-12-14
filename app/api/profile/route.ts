import { firestore } from "@/lib/firebase/admin";
import { requireUser, errorJson } from "@/lib/api";
import { cleanDisplayName } from "@/lib/validators";
export const runtime = "nodejs";
export async function POST(req: Request) {
  const uid = await requireUser();
  if (!uid) return errorJson("Sign in first", 401);
  const body = await req.json().catch(() => null);
  let displayName: string;
  try {
    displayName = cleanDisplayName(body?.name);
  } catch {
    return errorJson(
      "Choose a clean name, 3–20 letters, numbers or underscores",
    );
  }
  const normalized = displayName.toLowerCase();
  const db = firestore();
  const user = db.collection("profiles").doc(uid),
    nameDoc = db.collection("displayNames").doc(normalized);
  try {
    await db.runTransaction(async (tx) => {
      const existing = await tx.get(user);
      const occupied = await tx.get(nameDoc);
      if (occupied.exists && occupied.data()?.uid !== uid)
        throw Error("Name unavailable");
      const old = existing.data()?.nameLower;
      if (old && old !== normalized)
        tx.delete(db.collection("displayNames").doc(old));
      tx.set(nameDoc, { uid });
      tx.set(
        user,
        { displayName, nameLower: normalized, updatedAt: new Date() },
        { merge: true },
      );
    });
    return Response.json({ ok: true });
  } catch {
    return errorJson("Name unavailable", 409);
  }
}
