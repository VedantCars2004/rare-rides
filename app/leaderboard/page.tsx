"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, Crown, Flag, Trophy, Zap } from "lucide-react";
import { useGarage } from "@/components/GameProvider";
import { EmptyState, ErrorNotice } from "@/components/GameUI";
import { formatNumber, initials, progression, type Driver } from "@/lib/game";
export default function Board() {
  const [rows, setRows] = useState<Driver[]>([]),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true);
  const { data } = useGarage();
  const load = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/leaderboard");
      if (!response.ok)
        throw Error("The leaderboard is taking a pit stop. Please try again.");
      setRows(await response.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Leaderboard unavailable.");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  const index = data?.displayName
    ? rows.findIndex((r) => r.name === data.displayName)
    : -1;
  return (
    <div className="shell page-content">
      <div className="page-title">
        <div>
          <p className="eyebrow text-lime">
            <Flag size={14} />
            THE GLOBAL STARTING GRID
          </p>
          <h1>
            The leaderboard<span className="text-lime">.</span>
          </h1>
          <p className="muted">
            Great discoveries. Well-earned places. A little friendly
            competition.
          </p>
        </div>
        <span className="ranking-period">
          <span className="live-dot" />
          ALL-TIME / TOP 100
        </span>
      </div>
      {error ? (
        <ErrorNotice message={error} retry={() => void load()} />
      ) : loading ? (
        <div role="status" aria-label="Loading rankings">
          <div className="podium-grid">
            {[1, 2, 3].map((n) => (
              <div className="skeleton podium-skeleton" key={n} />
            ))}
          </div>
          <div className="skeleton ranking-skeleton" />
        </div>
      ) : !rows.length ? (
        <EmptyState
          title="The starting grid is yours."
          description="No ranked discoveries yet. Get out there, collect your first car, and set the pace."
        />
      ) : (
        <>
          <div className="podium-grid">
            {rows.slice(0, 3).map((r, i) => (
              <article
                className={`podium-card podium-${i + 1} ${data?.displayName === r.name ? "is-you" : ""}`}
                key={r.name}
              >
                <span className="podium-place">
                  {i === 0 ? <Crown size={22} /> : <Trophy size={19} />}
                  <span>0{i + 1}</span>
                </span>
                <div className="avatar podium-avatar">{initials(r.name)}</div>
                <h2>
                  {r.name}
                  {data?.displayName === r.name && <small>YOU</small>}
                </h2>
                <span className="podium-level">
                  LEVEL {progression(r.points).level}
                </span>
                <strong className="podium-xp">
                  {formatNumber(r.points)}
                  <small>XP</small>
                </strong>
                <p>
                  {formatNumber(r.spots)} unique{" "}
                  {r.spots === 1 ? "ride" : "rides"}
                </p>
                <div className="podium-plinth">
                  {i === 0
                    ? "SETTING THE PACE"
                    : i === 1
                      ? "CHASING THE CROWN"
                      : "ON THE PODIUM"}
                </div>
              </article>
            ))}
          </div>
          {data?.displayName && (
            <div className="your-rank">
              <div>
                <Trophy size={20} />
                <span>
                  {index >= 0
                    ? `You’re #${index + 1} on the grid.`
                    : "Your next discovery could put you on the grid."}
                  <small>
                    {index >= 0
                      ? `${formatNumber(rows[index].points)} XP · Keep the discoveries coming.`
                      : "Rank appears when you enter the top 100."}
                  </small>
                </span>
              </div>
              <Link href="/hunt" className="text-link">
                Go earn your next spot
                <ArrowUpRight size={17} />
              </Link>
            </div>
          )}
          <div className="ranking-table">
            <div className="ranking-row ranking-header">
              <span>RANK</span>
              <span>DRIVER</span>
              <span>UNIQUE RIDES</span>
              <span>TOTAL XP</span>
            </div>
            {rows.map((r, i) => (
              <div
                key={r.name}
                className={`ranking-row ${r.name === data?.displayName ? "current-player" : ""}`}
              >
                <span
                  className={`ranking-position ${i < 3 ? `podium-${i + 1}` : ""}`}
                >
                  {i < 3 ? <Trophy size={17} /> : null}
                  <span>{String(i + 1).padStart(2, "0")}</span>
                </span>
                <span className="rank-driver">
                  <span className="avatar avatar-small">
                    {initials(r.name)}
                  </span>
                  <span>
                    <strong>{r.name}</strong>
                    <small>LEVEL {progression(r.points).level}</small>
                  </span>
                  {r.name === data?.displayName && (
                    <span className="you-badge">YOU</span>
                  )}
                </span>
                <span className="rank-spots">{formatNumber(r.spots)}</span>
                <span className="rank-xp">
                  {formatNumber(r.points)} <small>XP</small>
                </span>
              </div>
            ))}
          </div>
          <p className="ranking-note">
            <Zap size={14} />
            All-time XP from unique discoveries. Every ride counts once.
          </p>
        </>
      )}
    </div>
  );
}
