// Run explicitly with Node's --experimental-strip-types flag.
// Uses a public sample image and isolated, temporary database documents.
// Never creates users, real sightings, collection entries, or XP.
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { cert, initializeApp, deleteApp } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
import { identifyCar, IdentificationError } from "../lib/scanIdentification.ts";

const report = (stage, result) =>
  console.log("scan-flow-diagnostic", JSON.stringify({ stage, ...result }));
const safeCode = (error) =>
  typeof error?.code === "number" ||
  (typeof error?.code === "string" && /^[A-Z_a-z0-9/-]{1,60}$/.test(error.code))
    ? error.code
    : undefined;
let app,
  db,
  references = [],
  stage = "identify";
try {
  const image = await readFile(
    new URL("../public/images/hero-car.jpg", import.meta.url),
  );
  const car = await identifyCar("", {
    mime: "image/jpeg",
    data: image.toString("base64"),
  });
  report(stage, {
    ok: car.valid,
    make: car.make,
    model: car.model,
    rarity: car.rarity,
  });
  if (!car.valid) throw Error("Sample was not recognized");

  stage = "firebase-config";
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) throw Error("Missing Firebase configuration");
  const account = JSON.parse(
    raw.trim().startsWith("{")
      ? raw
      : Buffer.from(raw, "base64").toString("utf8"),
  );
  app = initializeApp(
    {
      credential: cert(account),
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    },
    `scan-diagnostic-${randomUUID()}`,
  );
  db = getFirestore(app);
  report(stage, {
    ok: true,
    projectMatches:
      account.project_id === process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  });

  stage = "auth-read";
  const users = await getAuth(app).listUsers(1);
  report(stage, { ok: true, hasRegisteredPlayers: users.users.length > 0 });

  stage = "garage-read";
  const profiles = await db.collection("profiles").limit(5).get();
  report(stage, {
    ok: true,
    checkedProfiles: profiles.size,
    profilesWithDriverTags: profiles.docs.filter(
      (doc) =>
        typeof doc.data().displayName === "string" &&
        doc.data().displayName.length > 0,
    ).length,
  });

  stage = "database-transaction";
  const folder = db
    .collection("_diagnostics")
    .doc(`scan-${randomUUID()}`)
    .collection("records");
  const profile = folder.doc("profile"),
    unique = folder.doc("unique"),
    sighting = folder.doc("sighting");
  references = [profile, unique, sighting];
  await profile.set({ count: 0 });
  const save = () =>
    db.runTransaction(async (tx) => {
      const [existing, current] = await Promise.all([
        tx.get(unique),
        tx.get(profile),
      ]);
      if (existing.exists) return "duplicate";
      if (!current.exists) throw Error("Temporary profile missing");
      tx.create(sighting, { ...car, createdAt: FieldValue.serverTimestamp() });
      tx.create(unique, { createdAt: FieldValue.serverTimestamp() });
      tx.update(profile, { count: FieldValue.increment(1) });
      return "saved";
    });
  const first = await save(),
    repeated = await save();
  const saved = await profile.get();
  const ok =
    first === "saved" && repeated === "duplicate" && saved.data().count === 1;
  report(stage, { ok, first, repeated, savedCount: saved.data().count });
  if (!ok) throw Error("Transaction verification failed");
} catch (error) {
  report(stage, {
    ok: false,
    ...(error instanceof IdentificationError
      ? error.diagnostics()
      : { errorType: error?.name || "Error", code: safeCode(error) }),
  });
  process.exitCode = 1;
} finally {
  if (db && references.length) {
    try {
      const batch = db.batch();
      references.forEach((ref) => batch.delete(ref));
      await batch.commit();
      report("cleanup", { ok: true, deletedDocuments: references.length });
    } catch (error) {
      report("cleanup", { ok: false, code: safeCode(error) });
      process.exitCode = 1;
    }
  }
  if (app) await deleteApp(app);
}
