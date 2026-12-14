"use client";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowUpRight,
  CarFront,
  Crown,
  Factory,
  Search,
  SlidersHorizontal,
  Zap,
} from "lucide-react";
import CarInspection from "@/components/CarInspection";
import type { Car } from "@/lib/game";
import RequirePlayer from "@/components/RequirePlayer";
import { useGarage } from "@/components/GameProvider";
import {
  CarCard,
  EmptyState,
  ErrorNotice,
  LoadingCards,
} from "@/components/GameUI";
import {
  collectionStats,
  filterCars,
  formatNumber,
  TIERS,
  type SortOrder,
  type Tier,
} from "@/lib/game";
export default function Garage() {
  return (
    <RequirePlayer>
      <Collection />
    </RequirePlayer>
  );
}
function Collection() {
  const { data, loading, error, refresh } = useGarage();
  const [tier, setTier] = useState<Tier | "All">("All");
  const [sort, setSort] = useState<SortOrder>("recent");
  const [query, setQuery] = useState("");
  const [inspected, setInspected] = useState<Car | null>(null);
  const stats = collectionStats(data?.spots || []);
  const cars = filterCars(data?.spots || [], tier, sort, query);
  return (
    <div className="shell page-content">
      <div className="page-title">
        <div>
          <p className="eyebrow text-lime">
            {data?.displayName
              ? `${data.displayName}’S COLLECTION`
              : "YOUR PERSONAL COLLECTION"}
          </p>
          <h1>
            My garage<span className="text-lime">.</span>
          </h1>
          <p className="muted">Every ride has a story. These are yours.</p>
        </div>
        <Link href="/hunt" className="btn">
          Find your next ride
          <ArrowUpRight size={18} />
        </Link>
      </div>
      <div className="garage-stats">
        {[
          { icon: CarFront, value: data?.totalSpots, label: "Unique rides" },
          { icon: Zap, value: data?.points, label: "Total XP" },
          {
            icon: Crown,
            value: data ? stats.legendary : undefined,
            label: "Legendaries",
          },
          {
            icon: Factory,
            value: data ? stats.manufacturers : undefined,
            label: "Manufacturers",
          },
        ].map(({ icon: Icon, value, label }) => (
          <div key={label}>
            <Icon size={20} />
            <strong>{value === undefined ? "—" : formatNumber(value)}</strong>
            <span>{label}</span>
          </div>
        ))}
      </div>
      {error && <ErrorNotice message={error} retry={() => void refresh()} />}
      <div className="collection-toolbar">
        <div className="search-field">
          <Search size={17} />
          <input
            aria-label="Search your garage"
            placeholder="Search make or model…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <label className="sort-control">
          <SlidersHorizontal size={15} />
          <span className="sr-only">Sort collection</span>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortOrder)}
          >
            <option value="recent">Most recent</option>
            <option value="rarity">Rarest first</option>
            <option value="xp">Highest XP</option>
            <option value="make">Manufacturer</option>
          </select>
        </label>
      </div>
      <div className="filter-tabs" aria-label="Filter collection by rarity">
        {(["All", ...TIERS] as const).map((t) => (
          <button
            key={t}
            aria-pressed={tier === t}
            className={`${tier === t ? "selected " : ""}${t !== "All" ? `tier-${t.toLowerCase()}` : ""}`}
            onClick={() => setTier(t)}
          >
            {t !== "All" && <span />}
            {t}
            {t === "All" && data && <small>{data.spots.length}</small>}
          </button>
        ))}
      </div>
      {loading && !data ? (
        <LoadingCards count={6} />
      ) : data?.spots.length ? (
        <>
          <div className="collection-caption">
            <span>
              {cars.length} {cars.length === 1 ? "ride" : "rides"} in view
            </span>
            <span>COLLECTED IN THE REAL WORLD</span>
          </div>
          {cars.length ? (
            <div className="card-grid">
              {cars.map((car) => (
                <CarCard key={car.id} car={car} onInspect={setInspected} />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <Search size={30} />
              <h3>No rides in this lane. Yet.</h3>
              <p>Try a different rarity or search.</p>
              <button
                className="btn btn-ghost"
                onClick={() => {
                  setTier("All");
                  setQuery("");
                }}
              >
                Clear filters
              </button>
            </div>
          )}
          <div className="collection-milestone">
            <div>
              <strong>Next collection milestone</strong>
              <span>
                {stats.count} / {Math.ceil((stats.count + 1) / 10) * 10} unique
                rides
              </span>
            </div>
            <div className="progress-track">
              <span
                style={{
                  width: `${(stats.count / (Math.ceil((stats.count + 1) / 10) * 10)) * 100}%`,
                }}
              />
            </div>
            <p className="muted text-sm">
              A collection built one great discovery at a time.
            </p>
          </div>
        </>
      ) : !error && !loading ? (
        <EmptyState />
      ) : null}
      <CarInspection car={inspected} onClose={() => setInspected(null)} />
      <p className="garage-note">
        Vehicle art is illustrative. Your camera photos are used for
        identification and are not stored by Rare Rides.
      </p>
    </div>
  );
}
