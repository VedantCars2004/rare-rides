"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import {
  Camera,
  Compass,
  LogOut,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import Navbar from "./Navbar";
import GameDialog from "./GameDialog";
import { useGame } from "./GameExperience";
import { useUser } from "./AuthProvider";
import { useGarage } from "./GameProvider";
const GarageScene = dynamic(() => import("./GarageScene"), { ssr: false });
export default function GameApp({ children }: { children: React.ReactNode }) {
  const path = usePathname(),
    { preferences, motion, update, play } = useGame(),
    { user, logout, loading: authLoading } = useUser();
  const { loading: garageLoading } = useGarage();
  const [worldEntered, setWorldEntered] = useState(path === "/");
  const [worldReady, setWorldReady] = useState(false);
  useEffect(() => {
    if (worldEntered && !authLoading && (!user || !garageLoading))
      setWorldReady(true);
  }, [worldEntered, authLoading, user, garageLoading]);
  const [dialog, setDialog] = useState<"help" | "settings" | null>(null),
    [fullscreen, setFullscreen] = useState(false),
    [screenMessage, setScreenMessage] = useState("");
  useEffect(() => {
    const change = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", change);
    return () => document.removeEventListener("fullscreenchange", change);
  }, []);
  useEffect(() => {
    if (path === "/") setWorldEntered(true);
    setDialog(null);
    setScreenMessage("");
  }, [path]);
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen)
        await document.documentElement.requestFullscreen();
      else throw Error();
    } catch {
      setScreenMessage(
        "Fullscreen is unavailable in this browser. On a phone, add Rare Rides to your home screen for an app-style view.",
      );
    }
  }
  return (
    <div
      className={`game-app ${path === "/" ? "at-base" : "in-menu"} ${motion ? "with-motion" : "still-mode"}`}
      data-zone={path}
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
          <GarageScene active={path === "/"} />
        ) : (
          <div className="terminal-backdrop" />
        )}
      </div>
      <div className="game-vignette" aria-hidden="true" />
      <Navbar
        onHelp={() => setDialog("help")}
        onSettings={() => setDialog("settings")}
        onFullscreen={() => void toggleFullscreen()}
        fullscreen={fullscreen}
      />
      <main
        id="main-content"
        className={`game-view ${path === "/" ? "lobby-view" : "menu-view"}`}
        key={path}
      >
        <div className="game-view-content">{children}</div>
      </main>
      {screenMessage && !dialog && (
        <div className="game-toast" role="status">
          <p>{screenMessage}</p>
          <button className="text-link" onClick={() => setScreenMessage("")}>
            Dismiss
          </button>
        </div>
      )}
      <GameDialog
        open={dialog === "settings"}
        onClose={() => setDialog(null)}
        title="Game settings"
        eyebrow="MAKE YOURSELF AT HOME"
      >
        <div className="game-setting">
          <div>
            <strong>Interface sound</strong>
            <p>
              Short cues for menu actions and discoveries. Off until you turn it
              on.
            </p>
          </div>
          <button
            data-silent
            type="button"
            className={`setting-toggle ${preferences.sound ? "enabled" : ""}`}
            aria-label="Interface sound"
            aria-pressed={preferences.sound}
            onClick={() => update({ sound: !preferences.sound })}
          >
            {preferences.sound ? <Volume2 size={17} /> : <VolumeX size={17} />}
            {preferences.sound ? "On" : "Off"}
          </button>
        </div>
        <div className="game-setting">
          <div>
            <strong>Ambient motion</strong>
            <p>
              Slow camera movement and game transitions. Your device’s
              reduced-motion setting always takes priority.
            </p>
          </div>
          <button
            type="button"
            className={`setting-toggle ${preferences.motion ? "enabled" : ""}`}
            aria-label="Ambient motion"
            aria-pressed={preferences.motion}
            onClick={() => update({ motion: !preferences.motion })}
          >
            {preferences.motion ? "On" : "Off"}
          </button>
        </div>
        <div className="game-setting">
          <div>
            <strong>Lightweight graphics</strong>
            <p>
              Lower the showroom resolution to save GPU power. Your collection
              stays the same.
            </p>
          </div>
          <button
            type="button"
            className={`setting-toggle ${preferences.lowGraphics ? "enabled" : ""}`}
            aria-label="Lightweight graphics"
            aria-pressed={preferences.lowGraphics}
            onClick={() => update({ lowGraphics: !preferences.lowGraphics })}
          >
            {preferences.lowGraphics ? "On" : "Off"}
          </button>
        </div>
        <button
          className="btn btn-ghost w-full mt-6"
          onClick={() => void toggleFullscreen()}
        >
          {fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
        </button>
        {screenMessage && (
          <p className="settings-message" role="status">
            {screenMessage}
          </p>
        )}
        {user && (
          <button
            className="text-link game-logout"
            onClick={() => void logout()}
          >
            <LogOut size={16} />
            Sign out
          </button>
        )}
        <p className="settings-footnote">
          Preferences are saved on this device. Identification and saving
          discoveries need an internet connection.
        </p>
      </GameDialog>
      <GameDialog
        open={dialog === "help"}
        onClose={() => setDialog(null)}
        title="Your next great find."
        eyebrow="HOW TO PLAY"
      >
        <div className="game-help-steps">
          {[
            {
              icon: Compass,
              title: "Head into the real world.",
              text: "Look for a car that makes you stop and look. Stay safe and respect private property.",
            },
            {
              icon: Camera,
              title: "Frame it. Capture it.",
              text: "Open Hunt and take a real photo with the live camera. Gemini identifies the car and estimates its rarity.",
            },
            {
              icon: Sparkles,
              title: "Reveal your discovery.",
              text: "Each unique car joins your garage and earns rarity × rarity XP. Collecting the same car again earns no extra XP.",
            },
            {
              icon: Trophy,
              title: "Bring your crew.",
              text: "Add friends by Driver Tag. Your leaderboard contains only you and the people you add.",
            },
          ].map(({ icon: Icon, title, text }, i) => (
            <article key={title}>
              <span>
                <Icon size={23} />
              </span>
              <div>
                <small>0{i + 1}</small>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </article>
          ))}
        </div>
        <Link
          className="btn w-full"
          href={user ? "/hunt" : "/login"}
          onClick={() => setDialog(null)}
        >
          <ScanLine size={18} />
          {user ? "Start Hunt" : "Create your driver pass"}
        </Link>
        <p className="settings-footnote">
          <ShieldCheck size={13} />
          Photos are processed for identification and not stored by Rare Rides.
          Showroom vehicles are stylized illustrations.
        </p>
      </GameDialog>
    </div>
  );
}
