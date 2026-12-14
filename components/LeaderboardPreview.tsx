"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Trophy } from "lucide-react";
import { formatNumber, initials, type Driver } from "@/lib/game";
export default function LeaderboardPreview() {
  const [rows, setRows] = useState<Driver[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    fetch("/api/leaderboard")
      .then(async (r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((d) => {
        if (active) setRows(d.slice(0, 3));
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, []);
  return (
    <section className="leaderboard-teaser panel">
      <div className="teaser-copy">
        <span className="eyebrow text-lime">
          <Trophy size={15} /> THE STREETS HAVE A LEADERBOARD
        </span>
        <h2>
          Your garage.
          <br />
          Your bragging rights.
        </h2>
        <p className="muted">
          Every unique discovery counts. See who’s setting the pace.
        </p>
        <Link href="/leaderboard" className="text-link">
          Meet the competition
          <ArrowUpRight size={17} />
        </Link>
      </div>
      <div className="teaser-ranks">
        {error ? (
          <p className="muted">
            The grid is taking a pit stop. Check the leaderboard again soon.
          </p>
        ) : rows === null ? (
          <div
            className="skeleton h-48 rounded-xl"
            aria-label="Loading leaderboard"
          />
        ) : rows.length ? (
          rows.map((r, i) => (
            <div className="mini-rank" key={r.name}>
              <span className={`rank-number podium-${i + 1}`}>0{i + 1}</span>
              <span className="avatar avatar-small">{initials(r.name)}</span>
              <strong>{r.name}</strong>
              <span className="text-lime">
                {formatNumber(r.points)} <small>XP</small>
              </span>
            </div>
          ))
        ) : (
          <div className="teaser-empty">
            <Trophy size={32} />
            <h3>The starting grid is open.</h3>
            <p>No ranked discoveries yet. Your name could be first.</p>
            <Link href="/login" className="text-link">
              Take your place
              <ArrowUpRight size={16} />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
