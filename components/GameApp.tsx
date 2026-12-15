"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import Navbar from "./Navbar";
import GameDialog from "./GameDialog";
import { useGame, type GamePanel } from "./GameExperience";
import { useUser } from "./AuthProvider";
import { useGarage } from "./GameProvider";
import LoginPanel from "./LoginPanel";
import DriverPanel from "./DriverPanel";
import GarageCollection from "./GarageCollection";
import FriendsBoard from "./FriendsBoard";
import Spot from "./Spot";
const GarageScene = dynamic(() => import("./GarageScene"), { ssr: false });
const titles: Record<GamePanel, string> = {
  hunt: "Hunt",
  garage: "My garage",
  friends: "Friends leaderboard",
  driver: "Driver settings",
  help: "How to play",
};
export default function GameApp({ children }: { children: React.ReactNode }) {
  const { panel, openPanel, closePanel, motion, play } = useGame(),
    { user, loading: authLoading } = useUser(),
    { data, loading: garageLoading } = useGarage();
  const [worldReady, setWorldReady] = useState(false);
  useEffect(() => {
    if (!authLoading && (!user || !garageLoading)) setWorldReady(true);
  }, [authLoading, user, garageLoading]);
  useEffect(() => {
    const url = new URL(location.href);
    const target = url.searchParams.get("open");
    if (target && Object.hasOwn(titles, target)) openPanel(target as GamePanel);
    else if (url.searchParams.has("oobCode")) openPanel("driver");
    if (target) {
      url.searchParams.delete("open");
      history.replaceState(
        history.state,
        "",
        url.pathname + url.search + url.hash,
      );
    }
  }, [openPanel]);
  const needsTag = !!user && !!data && !data.displayName && panel !== "help";
  const title =
    panel === "help"
      ? titles.help
      : authLoading
        ? "Connecting…"
        : !user
          ? "Sign in"
          : needsTag
            ? "Choose your Driver Tag"
            : panel
              ? titles[panel]
              : "";
  return (
    <div
      className={`game-app at-base simple-game ${motion ? "with-motion" : "still-mode"}`}
      onClickCapture={(event) => {
        if (
          event.target instanceof Element &&
          event.target.closest("a,button") &&
          !event.target.closest("[data-silent]")
        )
          play("select");
      }}
    >
      <div className="game-world">
        {worldReady ? (
          <GarageScene active={panel === null} />
        ) : (
          <div className="terminal-backdrop" />
        )}
      </div>
      <div className="game-vignette" aria-hidden="true" />
      <Navbar />
      <main id="main-content" className="game-view lobby-view">
        <div className="game-view-content">{children}</div>
      </main>
      <GameDialog
        open={panel !== null}
        onClose={closePanel}
        title={title}
        className={`simple-popup popup-${panel || "closed"}`}
      >
        {panel === "help" ? (
          <div className="simple-instructions">
            <ol>
              <li>Find a car in the real world.</li>
              <li>Tap Hunt and take a photo.</li>
              <li>Collect the car and earn XP.</li>
            </ol>
            <p>Rarer cars earn more XP. Each unique car scores once.</p>
            <p>Add friends by Driver Tag in the trophy popup.</p>
            <small>
              Photos are used for AI identification, then discarded by Rare
              Rides. Stay safe and respect private property.
            </small>
          </div>
        ) : authLoading ? (
          <p role="status" className="muted">
            Opening your driver session…
          </p>
        ) : !user ? (
          <LoginPanel />
        ) : needsTag ? (
          <DriverPanel onboarding />
        ) : panel === "hunt" ? (
          garageLoading && !data ? (
            <p role="status" className="muted">
              Preparing the camera…
            </p>
          ) : (
            <Spot />
          )
        ) : panel === "garage" ? (
          <GarageCollection />
        ) : panel === "friends" ? (
          <FriendsBoard />
        ) : panel === "driver" ? (
          <DriverPanel />
        ) : null}
      </GameDialog>
    </div>
  );
}
