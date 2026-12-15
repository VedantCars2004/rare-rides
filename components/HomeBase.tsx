"use client";
import { Camera, HelpCircle, LoaderCircle } from "lucide-react";
import { useGame } from "./GameExperience";
import { useGarage } from "./GameProvider";
import { useUser } from "./AuthProvider";
import { RarityBadge } from "./GameUI";
export default function HomeBase() {
  const { openPanel, featured } = useGame(),
    { loading } = useUser(),
    { error, refresh } = useGarage();
  return (
    <section className="simple-home" aria-label="Rare Rides game">
      <div className="simple-start">
        <h1>
          RARE
          <br />
          <span>RIDES.</span>
        </h1>
        <p>Spot. Snap. Collect.</p>
        <button
          className="btn simple-hunt"
          onClick={() => openPanel("hunt")}
          disabled={loading}
        >
          {loading ? (
            <LoaderCircle size={21} className="spin" />
          ) : (
            <Camera size={22} />
          )}
          Hunt
        </button>
        <button
          className="simple-help"
          aria-label="How to play"
          onClick={() => openPanel("help")}
        >
          <HelpCircle size={15} />
          How to play
        </button>
        {error && (
          <div className="simple-offline" role="alert">
            <p>Your garage couldn’t load.</p>
            <button className="text-link" onClick={() => void refresh()}>
              Retry
            </button>
          </div>
        )}
      </div>
      <div className="simple-featured">
        {featured ? (
          <>
            <p>{featured.make}</p>
            <h2>{featured.model}</h2>
            <RarityBadge rarity={featured.rarity} />
          </>
        ) : (
          <h2>Your next find belongs here.</h2>
        )}
        <small>Showroom illustration</small>
      </div>
    </section>
  );
}
