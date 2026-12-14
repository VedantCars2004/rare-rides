"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUpRight, Crown, Flag, Trophy, Zap } from "lucide-react";
import { useGarage } from "@/components/GameProvider";
import { EmptyState, ErrorNotice } from "@/components/GameUI";
import RequirePlayer from "@/components/RequirePlayer";
import Friends from "@/components/Friends";
import type { LeagueDriver } from "@/lib/league";
import { formatNumber, initials, progression } from "@/lib/game";
export default function LeaderboardPage() {
  return (
    <RequirePlayer>
      <Board />
    </RequirePlayer>
  );
}
function Board() {
  const [rows, setRows] = useState<LeagueDriver[]>([]),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true);
  const { data } = useGarage();
  const loadVersion = useRef(0);
  const load = useCallback(async () => {
    const version = ++loadVersion.current;
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/leaderboard", { cache: "no-store" });
      if (!response.ok)
        throw Error("The leaderboard is taking a pit stop. Please try again.");
      const rows = await response.json();
      if (version === loadVersion.current) setRows(rows);
    } catch (e) {
      if (version === loadVersion.current)
        setError(e instanceof Error ? e.message : "Leaderboard unavailable.");
    } finally {
      if (version === loadVersion.current) setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  const index = rows.findIndex((r) => r.isYou);
  return (
    <div className="shell page-content">
      <div className="page-title">
        <div>
          <p className="eyebrow text-lime">
            <Flag size={14} />
            YOUR FRIENDS. YOUR STARTING GRID.
          </p>
          <h1>
            Friends leaderboard<span className="text-lime">.</span>
          </h1>
          <p className="muted">
            Your crew, ranked by all-time XP. Every unique discovery counts.
          </p>
        </div>
        <span className="ranking-period">
          <span className="live-dot" />
          ALL-TIME / FRIENDS
        </span>
      </div>
      <Friends onChanged={() => void load()} />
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
        <>
          <EmptyState
            title="Make a name for yourself."
            description="Choose your Driver Tag on your profile to join your friends on the grid."
            hunt={false}
          />
          <Link className="text-link mt-4" href="/profile">
            Choose Driver Tag
            <ArrowUpRight size={16} />
          </Link>
        </>
      ) : (
        <>
          {rows.length > 1 && (
            <div
              className={`podium-grid crew-podium crew-size-${Math.min(rows.length, 3)}`}
            >
              {rows.slice(0, 3).map((r, i) => (
                <article
                  className={`podium-card podium-${i + 1} ${r.isYou ? "is-you" : ""}`}
                  key={r.id}
                >
                  <span className="podium-place">
                    {i === 0 ? <Crown size={22} /> : <Trophy size={19} />}
                    <span>0{i + 1}</span>
                  </span>
                  <div className="avatar podium-avatar">{initials(r.name)}</div>
                  <h2>
                    {r.name}
                    {r.isYou && <small>YOU</small>}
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
          )}
          {data?.displayName && (
            <div className="your-rank">
              <div>
                <Trophy size={20} />
                <span>
                  {index >= 0
                    ? `You’re #${index + 1} among your friends.`
                    : "Your driver will appear when your profile is ready."}
                  <small>
                    {index >= 0
                      ? `${formatNumber(rows[index].points)} XP · Keep the discoveries coming.`
                      : "Choose a Driver Tag to appear on your board."}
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
                key={r.id}
                className={`ranking-row ${r.isYou ? "current-player" : ""}`}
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
                  {r.isYou && <span className="you-badge">YOU</span>}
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
            Only you and your added friends. All-time XP. Every ride counts
            once.
          </p>
        </>
      )}
    </div>
  );
}
