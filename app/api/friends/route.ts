import { requireUser } from "@/lib/api";
import { addFriend, getLeague, removeFriend } from "@/lib/firebase/league";
import { driverTag, friendId, FriendError } from "@/lib/league";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };
const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers });
function failure(error: unknown) {
  return error instanceof FriendError
    ? json({ error: error.message }, error.status)
    : json(
        { error: "Your friend list is unavailable. Please try again." },
        503,
      );
}
export async function GET() {
  const uid = await requireUser();
  if (!uid) return json({ error: "Sign in to manage friends." }, 401);
  try {
    return json((await getLeague(uid)).filter((driver) => !driver.isYou));
  } catch (error) {
    return failure(error);
  }
}
export async function POST(request: Request) {
  const uid = await requireUser();
  if (!uid) return json({ error: "Sign in to manage friends." }, 401);
  try {
    const body = await request.json().catch(() => null);
    await addFriend(uid, driverTag(body?.name));
    return json({ ok: true });
  } catch (error) {
    return failure(error);
  }
}
export async function DELETE(request: Request) {
  const uid = await requireUser();
  if (!uid) return json({ error: "Sign in to manage friends." }, 401);
  try {
    const body = await request.json().catch(() => null);
    await removeFriend(uid, friendId(body?.id));
    return json({ ok: true });
  } catch (error) {
    return failure(error);
  }
}
