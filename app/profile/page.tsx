"use client";
import { LogOut, ShieldCheck } from "lucide-react";
import Profile from "@/components/Profile";
import { useUser } from "@/components/AuthProvider";
import RequirePlayer from "@/components/RequirePlayer";
import { useGarage } from "@/components/GameProvider";
import {
  Achievements,
  ErrorNotice,
  LevelProgress,
  SectionHeading,
} from "@/components/GameUI";
import { collectionStats, initials, spottedDate } from "@/lib/game";
export default function ProfilePage() {
  return (
    <RequirePlayer>
      <DriverProfile />
    </RequirePlayer>
  );
}
function DriverProfile() {
  const { logout } = useUser();
  const { data, error, refresh } = useGarage();
  const stats = collectionStats(data?.spots || []);
  return (
    <div className="shell page-content">
      <div className="page-title">
        <div>
          <p className="eyebrow text-lime">THE DRIVER BEHIND THE DISCOVERIES</p>
          <h1>
            Your identity<span className="text-lime">.</span>
          </h1>
          <p className="muted">Build a collection. Make a name.</p>
        </div>
      </div>
      {error && <ErrorNotice message={error} retry={() => void refresh()} />}
      <div className="profile-grid">
        <section className="identity-card panel">
          <div className="identity-top">
            <span className="eyebrow">RARE RIDES / DRIVER PASS</span>
            <ShieldCheck size={21} />
          </div>
          <span className="avatar avatar-large">
            {initials(data?.displayName || "Driver")}
          </span>
          <h2>{data?.displayName || "Your next chapter"}</h2>
          <p className="muted text-sm">
            {data?.displayName
              ? "REAL-WORLD CAR HUNTER"
              : "CHOOSE YOUR DRIVER TAG"}
          </p>
          <div className="identity-level">
            {data ? (
              <LevelProgress xp={data.points} />
            ) : (
              <p className="muted text-sm">
                Driver progress will appear with your collection.
              </p>
            )}
          </div>
          <div className="identity-stats">
            <div>
              <strong>{data ? stats.count : "—"}</strong>
              <span>Rides collected</span>
            </div>
            <div>
              <strong>{data ? stats.manufacturers : "—"}</strong>
              <span>Manufacturers</span>
            </div>
          </div>
          {data?.joinedAt && (
            <p className="text-xs muted">
              On the grid since {spottedDate(data.joinedAt)}
            </p>
          )}
          <div className="pass-barcode" aria-hidden="true" />
        </section>
        <Profile
          name={data?.displayName || ""}
          onSaved={() => void refresh()}
        />
      </div>
      <section className="section-block">
        <SectionHeading
          eyebrow="YOUR COLLECTION MILESTONES"
          title="Earned on the street."
        />
        {data ? (
          <Achievements cars={data.spots} />
        ) : (
          <p className="muted">Load your garage to see your achievements.</p>
        )}
      </section>
      <div className="profile-signout">
        <div>
          <h3>See you on the next hunt.</h3>
          <p className="muted text-sm">
            Your collection will be here when you get back.
          </p>
        </div>
        <button className="btn btn-ghost" onClick={() => void logout()}>
          <LogOut size={17} />
          Sign out
        </button>
      </div>
    </div>
  );
}
