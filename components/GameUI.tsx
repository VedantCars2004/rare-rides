import { ArrowUpRight, Zap } from "lucide-react";
import { formatNumber, spottedDate, tierFor, type Car } from "@/lib/game";
export function RarityBadge({ rarity }: { rarity: number }) {
  const tier = tierFor(rarity);
  return (
    <span className={`rarity-badge tier-${tier.toLowerCase()}`}>
      <span />
      {tier}
    </span>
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
