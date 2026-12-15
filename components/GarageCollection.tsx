"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, CarFront, Check, Search } from "lucide-react";
import { useGame } from "./GameExperience";
import { useGarage } from "./GameProvider";
import {
  CarCard,
  CarSilhouette,
  ErrorNotice,
  LoadingCards,
  RarityBadge,
} from "./GameUI";
import {
  filterCars,
  spottedDate,
  TIERS,
  tierFor,
  type Car,
  type Tier,
} from "@/lib/game";
export default function GarageCollection() {
  const { data, loading, error, refresh } = useGarage(),
    { feature, featured, closePanel, openPanel } = useGame();
  const [query, setQuery] = useState(""),
    [tier, setTier] = useState<Tier | "All">("All"),
    [selected, setSelected] = useState<Car | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (selected) heading.current?.focus({ preventScroll: true });
  }, [selected]);
  const cars = filterCars(data?.spots || [], tier, "recent", query);
  if (selected)
    return (
      <div
        className={`simple-car-detail tier-${tierFor(selected.rarity).toLowerCase()}`}
      >
        <button className="text-link" onClick={() => setSelected(null)}>
          <ArrowLeft size={16} />
          All cars
        </button>
        <h3 ref={heading} tabIndex={-1}>
          {selected.make} {selected.model}
        </h3>
        <RarityBadge rarity={selected.rarity} />
        <CarSilhouette make={selected.make} />
        <p className="dossier-generation">{selected.generation_or_years}</p>
        <p className="simple-car-xp">
          {selected.points} XP <span>· Rarity {selected.rarity}/10</span>
        </p>
        <p className="simple-car-description">{selected.why}</p>
        {spottedDate(selected.createdAt) && (
          <p className="simple-hint">
            Spotted {spottedDate(selected.createdAt)}
          </p>
        )}
        <button
          className="btn w-full"
          onClick={() => {
            feature(selected.id);
            closePanel();
          }}
        >
          {featured?.id === selected.id ? (
            <Check size={17} />
          ) : (
            <CarFront size={17} />
          )}
          {featured?.id === selected.id
            ? "Back to the game"
            : "Display in showroom"}
        </button>
        <p className="simple-hint">
          Stylized illustration. Photos aren’t stored.
        </p>
      </div>
    );
  return (
    <div className="simple-collection">
      {error && <ErrorNotice message={error} retry={() => void refresh()} />}
      {loading && !data ? (
        <LoadingCards count={2} />
      ) : data?.spots.length ? (
        <>
          <div className="simple-collection-tools">
            <div className="search-field">
              <Search size={16} />
              <input
                aria-label="Search your garage"
                placeholder="Find a car…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
            <label className="simple-rarity-select">
              <span className="sr-only">Filter by rarity</span>
              <select
                value={tier}
                onChange={(event) =>
                  setTier(event.target.value as Tier | "All")
                }
              >
                <option value="All">All rarities</option>
                {TIERS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className="simple-hint">
            {cars.length} {cars.length === 1 ? "car" : "cars"}
          </p>
          {cars.length ? (
            <div className="card-grid">
              {cars.map((car) => (
                <CarCard key={car.id} car={car} onInspect={setSelected} />
              ))}
            </div>
          ) : (
            <div className="popup-empty">
              <p>No cars match.</p>
              <button
                className="text-link"
                onClick={() => {
                  setTier("All");
                  setQuery("");
                }}
              >
                Clear filters
              </button>
            </div>
          )}
        </>
      ) : !error && !loading ? (
        <div className="popup-empty">
          <CarFront size={35} />
          <h3>Your first find is out there.</h3>
          <p>Take a photo to start your garage.</p>
          <button className="btn" onClick={() => openPanel("hunt")}>
            Hunt
          </button>
        </div>
      ) : null}
    </div>
  );
}
