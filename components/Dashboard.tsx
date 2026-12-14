"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  CarFront,
  Crown,
  ScanLine,
  Trophy,
  Zap,
} from "lucide-react";
import { useGarage } from "./GameProvider";
import {
  Achievements,
  CarCard,
  DailyChallenges,
  EmptyState,
  ErrorNotice,
  LevelProgress,
  LoadingCards,
  RarityGuide,
  SectionHeading,
} from "./GameUI";
import type { LeagueDriver } from "@/lib/league";
import { collectionStats, formatNumber } from "@/lib/game";
export default function Dashboard() {
  const { data, loading, error, refresh } = useGarage();
  const [ranks, setRanks] = useState<LeagueDriver[]>([]);
  useEffect(() => {
    fetch("/api/leaderboard", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then(setRanks)
      .catch(() => {});
  }, []);
  const stats = collectionStats(data?.spots || []);
  const rank = ranks.findIndex((d) => d.isYou);
  return (
    <div className="shell page-content">
      <div className="page-title">
        <div>
          <p className="eyebrow text-lime">GOOD TO SEE YOU ON THE GRID</p>
          <h1>
            Welcome back,
            <br className="sm:hidden" /> {data?.displayName || "driver"}
            <span className="text-lime">.</span>
          </h1>
          <p className="muted">
            A new day. A new discovery. Where will the road take you?
          </p>
        </div>
        <Link
          className="btn"
          href={data && !data.displayName ? "/profile" : "/hunt"}
        >
          <ScanLine size={19} />
          {data && !data.displayName ? "Create driver tag" : "Start Hunt"}
          <ArrowUpRight size={18} />
        </Link>
      </div>
      {error && (
        <ErrorNotice
          message={`${error} You can still explore and start a hunt.`}
          retry={() => void refresh()}
        />
      )}
      {data && !data.displayName && (
        <div className="onboarding-notice">
          <div>
            <strong>Every legend needs a name.</strong>
            <p>Choose your driver tag before claiming your first discovery.</p>
          </div>
          <Link className="text-link" href="/profile">
            Create your identity
            <ArrowUpRight size={17} />
          </Link>
        </div>
      )}
      <div className="dashboard-top">
        <div className="player-progress panel">
          <p className="eyebrow muted mb-5">YOUR JOURNEY</p>
          {loading && !data ? (
            <div className="skeleton h-20 rounded-xl" />
          ) : (
            <LevelProgress xp={data?.points || 0} />
          )}
        </div>
        <div className="stat-grid">
          {[
            {
              icon: Zap,
              label: "Total XP",
              value: data ? formatNumber(data.points) : loading ? "…" : "—",
            },
            {
              icon: CarFront,
              label: "Unique rides",
              value: data ? formatNumber(data.totalSpots) : loading ? "…" : "—",
            },
            {
              icon: Crown,
              label: "Legendary finds",
              value: data ? stats.legendary : loading ? "…" : "—",
            },
            {
              icon: Trophy,
              label: "Friends rank",
              value: rank >= 0 ? `#${rank + 1}` : "—",
            },
          ].map(({ icon: Icon, label, value }) => (
            <div className="stat-card" key={label}>
              <Icon size={18} />
              <strong>{value}</strong>
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>
      <section className="dashboard-hunt">
        <div className="radar-graphic" aria-hidden="true">
          <div />
          <div />
          <ScanLine size={34} />
        </div>
        <div>
          <span className="eyebrow text-lime">YOUR NEXT GREAT FIND</span>
          <h2>Out there. Waiting for you.</h2>
          <p className="muted">
            Open your scanner and turn a passing moment into a permanent
            collectible.
          </p>
        </div>
        <Link href="/hunt" className="btn">
          Let’s hunt
          <ArrowUpRight size={18} />
        </Link>
      </section>
      <section className="section-block">
        <SectionHeading
          eyebrow="FRESH IN THE GARAGE"
          title="Recent discoveries"
          href="/garage"
          action="My garage"
        />
        {loading && !data ? (
          <LoadingCards />
        ) : data?.spots.length ? (
          <div className="card-grid">
            {data.spots.slice(0, 3).map((car) => (
              <CarCard key={car.id} car={car} />
            ))}
          </div>
        ) : (
          <EmptyState
            title={error ? "Your collection will be back soon." : undefined}
            description={
              error
                ? "Try reloading your collection, or head out for a hunt."
                : undefined
            }
          />
        )}
      </section>
      <DailyChallenges />
      <section className="section-block">
        <SectionHeading
          eyebrow="LITTLE WINS. BIG STORIES."
          title="Your achievements"
          href="/profile"
          action="Driver profile"
        />
        {data ? (
          <Achievements cars={data.spots} />
        ) : loading ? (
          <LoadingCards />
        ) : (
          <p className="muted">
            Achievements will appear when your collection is available.
          </p>
        )}
      </section>
      <section className="section-block">
        <SectionHeading
          eyebrow="KNOW YOUR NEXT FIND"
          title="The rarity guide"
        />
        <RarityGuide />
      </section>
    </div>
  );
}
