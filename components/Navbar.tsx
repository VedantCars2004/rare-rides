"use client";
import { CarFront, Trophy, UserRound, Zap } from "lucide-react";
import { useGame } from "./GameExperience";
import { useGarage } from "./GameProvider";
import { useUser } from "./AuthProvider";
import { formatNumber, progression } from "@/lib/game";
export default function Navbar() {
  const { openPanel } = useGame(),
    { data } = useGarage(),
    { user, loading } = useUser();
  return (
    <header className="simple-hud">
      <div className="simple-player">
        <span className="simple-logo" aria-hidden="true">
          <Zap size={23} fill="currentColor" />
        </span>
        {user && data && (
          <span>
            <strong>{data.displayName || "Driver"}</strong>
            <small>
              Level {progression(data.points).level} ·{" "}
              {formatNumber(data.points)} XP
            </small>
          </span>
        )}
      </div>
      <nav className="bubble-controls" aria-label="Game controls">
        <button
          className="bubble-control"
          onClick={() => openPanel("garage")}
          aria-label="My garage"
          title="My garage"
          disabled={loading}
        >
          <CarFront size={21} />
          {data && data.totalSpots > 0 && (
            <span className="bubble-count">{data.totalSpots}</span>
          )}
        </button>
        <button
          className="bubble-control"
          onClick={() => openPanel("friends")}
          aria-label="Friends leaderboard"
          title="Friends leaderboard"
          disabled={loading}
        >
          <Trophy size={21} />
        </button>
        <button
          className="bubble-control"
          onClick={() => openPanel("driver")}
          aria-label={user ? "Driver settings" : "Sign in"}
          title={user ? "Driver settings" : "Sign in"}
          disabled={loading}
        >
          <UserRound size={21} />
        </button>
      </nav>
    </header>
  );
}
