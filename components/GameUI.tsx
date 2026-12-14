import Link from "next/link";
import {
  ArrowUpRight,
  CarFront,
  Check,
  Flag,
  LockKeyhole,
  Medal,
  ScanLine,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import {
  achievements,
  formatNumber,
  progression,
  spottedDate,
  tierFor,
  TIERS,
  type Car,
} from "@/lib/game";
export function RarityBadge({ rarity }: { rarity: number }) {
  const tier = tierFor(rarity);
  return (
    <span className={`rarity-badge tier-${tier.toLowerCase()}`}>
      <span />
      {tier}
    </span>
  );
}
export function LevelProgress({ xp = 0 }: { xp?: number }) {
  const p = progression(xp);
  return (
    <div className="level-progress">
      <div className="flex items-center gap-3">
        <span className="level-emblem">{p.level}</span>
        <div className="flex-1">
          <div className="flex justify-between gap-3 text-sm">
            <strong>
              Level {p.level}{" "}
              <span className="muted font-normal">
                ·{" "}
                {p.level < 5
                  ? "Street Scout"
                  : p.level < 10
                    ? "Road Hunter"
                    : "Garage Legend"}
              </span>
            </strong>
            <span className="text-lime">{formatNumber(p.xp)} XP</span>
          </div>
          <div
            className="progress-track"
            role="progressbar"
            aria-label={`Level ${p.level} progress`}
            aria-valuenow={Math.round(p.percent)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <span style={{ width: `${p.percent}%` }} />
          </div>
          <p className="text-xs muted mt-2">
            {formatNumber(p.remaining)} XP to Level {p.level + 1}
          </p>
        </div>
      </div>
    </div>
  );
}
export function CarSilhouette({ make }: { make: string }) {
  return (
    <div
      className="car-illustration"
      aria-label="Illustrated vehicle placeholder"
    >
      <span className="manufacturer-monogram">
        {make.slice(0, 2).toUpperCase()}
      </span>
      <svg viewBox="0 0 400 150" fill="none" aria-hidden="true">
        <path
          d="m30 100 20-25 74-15 43-37h89l61 42 45 12 13 33H25l5-10Z"
          fill="currentColor"
          fillOpacity=".12"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path
          d="m137 61 37-31h76l46 32H137Z"
          fill="currentColor"
          fillOpacity=".09"
          stroke="currentColor"
        />
        <path
          d="m225 31 3 31M48 87h42m242-2h26M118 103h157"
          stroke="currentColor"
          strokeOpacity=".5"
        />
        <circle
          cx="99"
          cy="109"
          r="25"
          fill="#111515"
          stroke="currentColor"
          strokeWidth="2"
        />
        <circle
          cx="99"
          cy="109"
          r="13"
          stroke="currentColor"
          strokeOpacity=".5"
        />
        <circle
          cx="303"
          cy="109"
          r="25"
          fill="#111515"
          stroke="currentColor"
          strokeWidth="2"
        />
        <circle
          cx="303"
          cy="109"
          r="13"
          stroke="currentColor"
          strokeOpacity=".5"
        />
      </svg>
      <span className="illustration-label">COLLECTION ILLUSTRATION</span>
    </div>
  );
}
export function CarCard({
  car,
  onInspect,
}: {
  car: Car;
  onInspect?: (car: Car) => void;
}) {
  return (
    <article className={`car-card tier-${tierFor(car.rarity).toLowerCase()}`}>
      <div className="car-card-top">
        <RarityBadge rarity={car.rarity} />
        <span className="rarity-score">
          {car.rarity}
          <small>/10</small>
        </span>
      </div>
      <CarSilhouette make={car.make} />
      <div className="car-card-body">
        <p className="eyebrow muted">{car.make}</p>
        <h3>{car.model}</h3>
        <p className="muted text-sm mt-1">
          {car.generation_or_years || "Generation unidentified"}
        </p>
        <div className="car-card-bottom">
          <span>
            <Zap size={14} />
            {formatNumber(car.points)} XP
          </span>
          <span>{spottedDate(car.createdAt) || "Date unavailable"}</span>
        </div>
        {car.why && <p className="car-description">{car.why}</p>}
        {onInspect && (
          <button
            type="button"
            className="car-inspect"
            aria-label={`Inspect ${car.make} ${car.model}`}
            onClick={() => onInspect(car)}
          >
            Inspect collectible
            <ArrowUpRight size={15} />
          </button>
        )}
      </div>
    </article>
  );
}
export function SectionHeading({
  eyebrow,
  title,
  href,
  action,
}: {
  eyebrow?: string;
  title: string;
  href?: string;
  action?: string;
}) {
  return (
    <div className="section-heading">
      <div>
        {eyebrow && <p className="eyebrow text-lime mb-2">{eyebrow}</p>}
        <h2>{title}</h2>
      </div>
      {href && (
        <Link className="text-link" href={href}>
          {action || "View all"}
          <ArrowUpRight size={16} />
        </Link>
      )}
    </div>
  );
}
export function EmptyState({
  title = "Your story starts on the street.",
  description = "Your first discovery is out there. Open the scanner and make it yours.",
  hunt = true,
}: {
  title?: string;
  description?: string;
  hunt?: boolean;
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <CarFront size={32} />
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
      {hunt && (
        <Link href="/hunt" className="btn">
          <ScanLine size={18} />
          Start your first hunt
          <ArrowUpRight size={17} />
        </Link>
      )}
    </div>
  );
}
export function LoadingCards({ count = 3 }: { count?: number }) {
  return (
    <div className="card-grid" role="status" aria-label="Loading collection">
      {Array.from({ length: count }, (_, i) => (
        <div className="skeleton skeleton-card" key={i} />
      ))}
      <span className="sr-only">Loading…</span>
    </div>
  );
}
export function ErrorNotice({
  message,
  retry,
}: {
  message: string;
  retry?: () => void;
}) {
  return (
    <div className="error-notice" role="alert">
      <p>{message}</p>
      {retry && (
        <button className="text-link" onClick={retry}>
          Try again
          <ArrowUpRight size={16} />
        </button>
      )}
    </div>
  );
}
export function RarityGuide() {
  return (
    <div className="rarity-guide">
      {TIERS.map((tier, i) => (
        <div
          className={`rarity-guide-item tier-${tier.toLowerCase()}`}
          key={tier}
        >
          <span className="rarity-gem">
            <Sparkles size={20} />
          </span>
          <strong>{tier}</strong>
          <span className="muted text-xs">
            {["1–2", "3–5", "6–7", "8–9", "10"][i]} rarity
          </span>
          <span className="tier-xp">
            {["1–4", "9–25", "36–49", "64–81", "100"][i]} XP
          </span>
        </div>
      ))}
    </div>
  );
}
export function Achievements({ cars }: { cars: Car[] }) {
  const icons = [Flag, CarFront, Medal, ScanLine, Trophy, Sparkles];
  return (
    <div className="achievement-grid">
      {achievements(cars).map((a, i) => {
        const Icon = icons[i];
        return (
          <article
            key={a.id}
            className={`achievement ${a.unlocked ? "unlocked" : ""}`}
          >
            <div className="flex justify-between">
              <span className="achievement-icon">
                <Icon size={22} />
              </span>
              {a.unlocked ? (
                <Check size={15} className="text-lime" />
              ) : (
                <LockKeyhole size={13} className="muted" />
              )}
            </div>
            <h3>{a.name}</h3>
            <p>{a.description}</p>
            <div className="achievement-progress">
              <span
                style={{
                  width: `${Math.min(100, (a.current / a.target) * 100)}%`,
                }}
              />
            </div>
            <span className="text-xs muted">
              {a.unlocked
                ? "Unlocked"
                : `${Math.min(a.current, a.target)} / ${a.target}`}
            </span>
          </article>
        );
      })}
    </div>
  );
}
export function DailyChallenges() {
  return (
    <section className="challenge-panel">
      <div>
        <span className="eyebrow text-cyan">
          <Flag size={14} /> DAILY CHALLENGES
        </span>
        <h3>A little inspiration for your next hunt.</h3>
        <p className="muted text-sm">
          Find an enthusiast car. Discover a new manufacturer. Take the scenic
          route.
        </p>
      </div>
      <div className="challenge-preview">
        <span>PREVIEW</span>
        <p>
          Just for the adventure.
          <br />
          No challenge rewards or completion tracking.
        </p>
      </div>
    </section>
  );
}
