"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CarFront,
  Compass,
  CircleHelp,
  Maximize2,
  Minimize2,
  ScanLine,
  Settings2,
  Trophy,
  UserRound,
  Zap,
} from "lucide-react";
import { useUser } from "./AuthProvider";
import { useGarage } from "./GameProvider";
import { formatNumber, initials, progression } from "@/lib/game";
const links = [
  { href: "/", label: "Home", caption: "BASE", icon: Compass },
  { href: "/garage", label: "Garage", caption: "GARAGE", icon: CarFront },
  { href: "/hunt", label: "Hunt", caption: "HUNT", icon: ScanLine },
  { href: "/leaderboard", label: "Leaderboard", caption: "CREW", icon: Trophy },
  { href: "/profile", label: "Profile", caption: "DRIVER", icon: UserRound },
];
const zones: Record<string, string> = {
  "/": "THE GARAGE",
  "/hunt": "FIELD SCANNER",
  "/garage": "YOUR COLLECTION",
  "/leaderboard": "CREW RANKINGS",
  "/profile": "DRIVER PASS",
  "/login": "DRIVER SIGN-IN",
};
export default function Navbar({
  onHelp,
  onSettings,
  onFullscreen,
  fullscreen,
}: {
  onHelp: () => void;
  onSettings: () => void;
  onFullscreen: () => void;
  fullscreen: boolean;
}) {
  const path = usePathname(),
    { user, loading } = useUser(),
    { data } = useGarage();
  const level = data ? progression(data.points) : null;
  return (
    <>
      <header className="game-hud">
        <Link href="/" className="game-brand" aria-label="Rare Rides home">
          <span>
            <Zap size={22} fill="currentColor" />
          </span>
          <strong>
            RARE<span>RIDES</span>
          </strong>
        </Link>
        <div className="hud-zone">
          <span className="live-dot" />
          {zones[path] || "RARE RIDES"}
        </div>
        <div className="hud-right">
          {user ? (
            <Link href="/profile" className="hud-driver">
              <span className="avatar avatar-small">
                {initials(data?.displayName || "Driver")}
              </span>
              <span className="hud-driver-name">
                {data?.displayName || "Choose driver tag"}
                {level && (
                  <small>
                    LVL {level.level} · {formatNumber(data!.points)} XP
                  </small>
                )}
                {level && (
                  <span
                    className="hud-xp-track"
                    role="progressbar"
                    aria-label={`Level ${level.level} progress`}
                    aria-valuenow={Math.round(level.percent)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <i style={{ width: `${level.percent}%` }} />
                  </span>
                )}
              </span>
            </Link>
          ) : (
            <Link className="hud-login" href="/login">
              {loading ? "CONNECTING…" : "DRIVER LOGIN"}
            </Link>
          )}
          <div className="hud-utilities">
            <button
              className="icon-button"
              onClick={onHelp}
              aria-label="How to play"
            >
              <CircleHelp size={19} />
            </button>
            <button
              className="icon-button fullscreen-control"
              onClick={onFullscreen}
              aria-label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            >
              {fullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
            </button>
            <button
              className="icon-button"
              onClick={onSettings}
              aria-label="Game settings"
            >
              <Settings2 size={19} />
            </button>
          </div>
        </div>
      </header>
      <nav className="game-dock" aria-label="Game navigation">
        {links.map(({ href, label, caption, icon: Icon }, i) => (
          <Link
            key={href}
            href={href}
            aria-label={label}
            aria-current={path === href ? "page" : undefined}
            className={`dock-item ${path === href ? "active" : ""} ${href === "/hunt" ? "dock-hunt" : ""}`}
          >
            <span className="dock-icon">
              <Icon size={href === "/hunt" ? 26 : 21} />
            </span>
            <span className="dock-caption">{caption}</span>
            <span className="dock-index" aria-hidden="true">
              0{i + 1}
            </span>
          </Link>
        ))}
      </nav>
    </>
  );
}
