import { randomUUID } from "node:crypto";
import { firestore } from "@/lib/firebase/admin";
import { requireUser, errorJson } from "@/lib/api";
import { identifyCar } from "@/lib/identifyCar";
import { IdentificationError } from "@/lib/scanIdentification";
import { pointsForRarity } from "@/lib/score";
import { FieldValue } from "firebase-admin/firestore";
export const runtime = "nodejs";
export const maxDuration = 60;
const TYPES = ["image/jpeg", "image/png", "image/webp"];
function correctMagic(bytes: Buffer, mime: string) {
  return mime === "image/jpeg"
    ? bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]))
    : mime === "image/png"
      ? bytes
          .subarray(0, 8)
          .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
      : bytes.toString("ascii", 0, 4) === "RIFF" &&
        bytes.toString("ascii", 8, 12) === "WEBP";
}
export async function POST(req: Request) {
  const uid = await requireUser();
  if (!uid) return errorJson("Sign in first", 401);
  const declared = Number(req.headers.get("content-length") || 0);
  if (declared > 4.5 * 1024 * 1024) return errorJson("Request too large", 413);
  const form = await req.formData().catch(() => null);
  if (!form) return errorJson("Invalid form data");
  const raw = form.get("name"),
    name = typeof raw === "string" ? raw.trim() : "",
    file = form.get("photo");
  if (name.length > 80) return errorJson("Name must be at most 80 characters");
  if (!(file instanceof File) || !file.size)
    return errorJson("A car photo is required");
  const mime = file.type;
  if (!TYPES.includes(mime) || file.size > 4 * 1024 * 1024)
    return errorJson("JPEG/PNG/WebP up to 4 MB only");
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!correctMagic(bytes, mime)) return errorJson("Invalid image signature");
  let identified: Awaited<ReturnType<typeof identifyCar>> | null = null;
  let stage: "profile" | "identify" | "save" = "profile";
  const requestId = randomUUID();
  try {
    const db = firestore(),
      profile = db.collection("profiles").doc(uid);
    const p = await profile.get();
    if (!p.exists || !p.data()?.displayName)
      return errorJson(
        "Choose your Driver Tag in Driver settings before collecting a car.",
      );
    stage = "identify";
    const car = await identifyCar(name, {
      mime,
      data: bytes.toString("base64"),
    });
    if (!car.valid)
      return errorJson(
        "No recognizable car found. Try a well-lit photo with the full vehicle in frame.",
        422,
      );
    identified = car;
    stage = "save";
    const points = pointsForRarity(car.rarity);
    const identity = [car.make, car.model, car.generation_or_years]
      .map((x) =>
        x
          .normalize("NFKD")
          .toLowerCase()
          .replace(/[^a-z0-9]/g, ""),
      )
      .join("|");
    const unique = profile
      .collection("collectedCars")
      .doc(encodeURIComponent(identity));
    const id = randomUUID();
    // Captures are used in memory for identification only.
    const earned = await db.runTransaction(async (tx) => {
      const [dupe, current] = await Promise.all([
        tx.get(unique),
        tx.get(profile),
      ]);
      if (dupe.exists) throw Error("Already spotted!");
      if (!current.exists) throw Error("Profile missing");
      const { valid, ...details } = car;
      tx.create(db.collection("spots").doc(id), {
        ...details,
        userId: uid,
        points,
        identity,
        createdAt: FieldValue.serverTimestamp(),
      });
      tx.create(unique, {
        userId: uid,
        spotId: id,
        createdAt: FieldValue.serverTimestamp(),
      });
      tx.update(profile, {
        points: FieldValue.increment(points),
        spots: FieldValue.increment(1),
      });
      const previousPoints =
        typeof current.data()?.points === "number" ? current.data()!.points : 0;
      return { previousPoints, totalPoints: previousPoints + points };
    });
    return Response.json({ id, ...car, points, ...earned });
  } catch (e) {
    if (e instanceof Error && e.message === "Already spotted!")
      return Response.json(
        {
          error: "Already spotted!",
          ...identified,
          points: 0,
          duplicate: true,
        },
        { status: 409 },
      );
    const provider = e instanceof IdentificationError ? e : null;
    const errorCode =
      e &&
      typeof e === "object" &&
      "code" in e &&
      (typeof e.code === "number" ||
        (typeof e.code === "string" && /^[a-zA-Z0-9_/-]{1,60}$/.test(e.code)))
        ? e.code
        : undefined;
    console.error("scan_failed", {
      requestId,
      stage,
      ...(provider
        ? provider.diagnostics()
        : { code: "SCAN_STORAGE", databaseCode: errorCode }),
    });
    return Response.json(
      {
        error:
          provider?.message ||
          (stage === "save"
            ? "The car was identified, but saving couldn’t be confirmed. Try again; duplicate protection prevents a second XP award."
            : "Your garage couldn’t be opened. Please try again in a moment."),
        code: provider?.code || "SCAN_STORAGE",
        requestId,
      },
      {
        status: provider?.status || 503,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  }
}
