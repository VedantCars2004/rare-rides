"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CarFront,
  ChevronLeft,
  ChevronRight,
  Crown,
  Flag,
  ScanLine,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import { useUser } from "./AuthProvider";
import { useGarage } from "./GameProvider";
import { PAINTS, useGame } from "./GameExperience";
import GameDialog from "./GameDialog";
import CarInspection from "./CarInspection";
import {
  Achievements,
  DailyChallenges,
  RarityBadge,
  RarityGuide,
} from "./GameUI";
import {
  achievements,
  collectionStats,
  formatNumber,
  progression,
} from "@/lib/game";
import type { LeagueDriver } from "@/lib/league";
export default function HomeBase() {
  const { user, loading: authLoading } = useUser(),
    { data, error, refresh } = useGarage(),
    { featured, feature, preferences, update } = useGame();
  const [dialog, setDialog] = useState<
      "milestones" | "guide" | "briefing" | null
    >(null),
    [inspecting, setInspecting] = useState(false),
    [ranks, setRanks] = useState<LeagueDriver[]>([]);
  useEffect(() => {
    if (!user) return;
    let alive = true;
    fetch("/api/leaderboard", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then((rows) => {
        if (alive) setRanks(rows);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [user]);
  const stats = collectionStats(data?.spots || []),
    level = data ? progression(data.points) : null,
    rank = ranks.findIndex((driver) => driver.isYou),
    awards = data ? achievements(data.spots) : [],
    next = awards.find((award) => !award.unlocked),
    cars = data?.spots || [],
    position = cars.findIndex((car) => car.id === featured?.id);
  function cycle(delta: number) {
    if (!cars.length) return;
    feature(cars[(position + delta + cars.length) % cars.length].id);
  }
  if (authLoading)
    return (
      <section className="game-boot" role="status">
        <span className="boot-symbol">
          <Zap size={38} fill="currentColor" />
        </span>
        <h1>RARE RIDES</h1>
        <p>OPENING YOUR GARAGE</p>
        <span className="boot-line" />
      </section>
    );
  return (
    <section
      className={`lobby ${user ? "player-lobby" : "guest-lobby"}`}
      aria-label="Garage home base"
    >
      <div className="lobby-intro">
        <p className="eyebrow">
          <span className="live-dot" />
          {user
            ? "YOUR HOME BASE / READY FOR DISCOVERY"
            : "A REAL-WORLD CAR HUNTING GAME"}
        </p>
        {user ? (
          <>
            <h1>
              Welcome back,
              <br />
              <span>{data?.displayName || "driver"}.</span>
            </h1>
            <p className="lobby-description">
              Your next great find is out there.
            </p>
          </>
        ) : (
          <>
            <h1 className="title-wordmark">
              RARE
              <br />
              <span>RIDES.</span>
            </h1>
            <p className="lobby-description">
              The world is your garage.
              <br />
              Go outside. Find something extraordinary.
            </p>
          </>
        )}
        <div className="lobby-actions">
          <Link
            className="btn game-play"
            aria-label={
              user
                ? data && !data.displayName
                  ? "Create driver tag"
                  : "Start Hunt"
                : "Start game"
            }
            href={
              user
                ? data && !data.displayName
                  ? "/profile"
                  : "/hunt"
                : "/login"
            }
          >
            <ScanLine size={22} />
            <span>
              {user
                ? data && !data.displayName
                  ? "Create driver tag"
                  : "Start Hunt"
                : "Start game"}
              <small>
                {user
                  ? "REAL CARS. REAL DISCOVERIES."
                  : "FREE TO PLAY · YOUR WORLD, COLLECTED"}
              </small>
            </span>
            <ArrowRight size={21} />
          </Link>
          <button
            className="lobby-briefing"
            onClick={() => setDialog(user ? "milestones" : "briefing")}
          >
            <BookOpen size={15} />
            {user ? "Your milestones" : "Mission briefing"}
            <span>↗</span>
          </button>
          {level && (
            <p className="lobby-next-level">
              {level.remaining} XP to Level {level.level + 1}
            </p>
          )}
          {error && (
            <p className="lobby-connection" role="alert">
              {error} Your scanner is still ready.
            </p>
          )}
        </div>
        {user && (
          <div className="lobby-objective">
            <div className="objective-label">
              <Flag size={13} />
              {next
                ? "NEXT MILESTONE"
                : data
                  ? "MILESTONES COMPLETE"
                  : "YOUR JOURNEY"}
            </div>
            {data ? (
              <>
                <strong>
                  {next?.name || "Every starter milestone. Earned."}
                </strong>
                <p>
                  {next?.description ||
                    "Keep exploring. Every unique ride adds to your story."}
                </p>
                {next && (
                  <>
                    <div className="objective-track">
                      <span
                        style={{
                          width: `${Math.min(100, (next.current / next.target) * 100)}%`,
                        }}
                      />
                    </div>
                    <span className="objective-progress">
                      {Math.min(next.current, next.target)} / {next.target}
                      <small>{level && `LEVEL ${level.level}`}</small>
                    </span>
                  </>
                )}
              </>
            ) : (
              <p>
                {error
                  ? "Collection unavailable. Your scanner is still ready."
                  : "Loading your collection…"}
              </p>
            )}
            {error && (
              <button className="text-link" onClick={() => void refresh()}>
                Reload collection
              </button>
            )}
          </div>
        )}
      </div>
      <div className="lobby-world-tag" aria-hidden="true">
        <span>RR / 01</span>
        <i />
        <small>THE GARAGE</small>
      </div>
      <div className={`showroom-identity ${featured ? "has-discovery" : ""}`}>
        <p className="eyebrow">
          {featured ? "FROM YOUR COLLECTION" : "THE SHOWROOM"}
        </p>
        {featured ? (
          <>
            <div className="showroom-name">
              <button
                className="icon-button"
                aria-label="Previous collected ride"
                disabled={cars.length < 2}
                onClick={() => cycle(-1)}
              >
                <ChevronLeft size={20} />
              </button>
              <button
                className="showroom-feature"
                onClick={() => setInspecting(true)}
              >
                <span>{featured.make}</span>
                <strong>{featured.model}</strong>
              </button>
              <button
                className="icon-button"
                aria-label="Next collected ride"
                disabled={cars.length < 2}
                onClick={() => cycle(1)}
              >
                <ChevronRight size={20} />
              </button>
            </div>
            <RarityBadge rarity={featured.rarity} />
          </>
        ) : (
          <>
            <h2>
              {user
                ? "Your next discovery belongs here."
                : "Built for the thrill of the find."}
            </h2>
            <p>
              {user
                ? "Collect a real car to feature its identity in your showroom."
                : "Photograph real cars. Reveal collectibles. Build your legend."}
            </p>
          </>
        )}
        <span className="showroom-art-note">
          STYLIZED SHOWROOM ILLUSTRATION · NOT A VEHICLE PHOTO
        </span>
      </div>
      <div className="lobby-paint" role="group" aria-label="Showroom paint">
        <span>SHOWROOM PAINT</span>
        <div>
          {PAINTS.map((paint) => (
            <button
              key={paint.color}
              className={preferences.paint === paint.color ? "selected" : ""}
              style={{ "--paint": paint.color } as React.CSSProperties}
              aria-label={`${paint.name} showroom paint`}
              aria-pressed={preferences.paint === paint.color}
              onClick={() => update({ paint: paint.color })}
            >
              <i />
            </button>
          ))}
        </div>
      </div>
      <button
        className="lobby-guide"
        aria-label="Field guide"
        onClick={() => setDialog("guide")}
      >
        <Sparkles size={17} />
        <span>
          FIELD GUIDE<small>KNOW YOUR NEXT FIND</small>
        </span>
        <BookOpen size={15} />
      </button>
      {user ? (
        <div className="lobby-stats">
          {[
            {
              icon: Zap,
              label: "Total XP",
              value: data ? formatNumber(data.points) : "—",
            },
            {
              icon: CarFront,
              label: "Unique rides",
              value: data ? stats.count : "—",
            },
            {
              icon: Crown,
              label: "Legendary finds",
              value: data ? stats.legendary : "—",
            },
            {
              icon: Trophy,
              label: "Friends rank",
              value: rank >= 0 ? `#${rank + 1}` : "—",
            },
          ].map(({ icon: Icon, label, value }) => (
            <div className="lobby-stat" key={label}>
              <Icon size={15} />
              <strong>{value}</strong>
              <span>{label}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="lobby-footnote">
          <span>
            <ScanLine size={13} />
            LIVE CAMERA HUNTS
          </span>
          <span>
            <Trophy size={13} />
            YOUR FRIENDS. YOUR RIVALS.
          </span>
        </div>
      )}
      <GameDialog
        open={dialog === "milestones"}
        onClose={() => setDialog(null)}
        title="Your milestones"
        eyebrow="PROGRESS / EARNED ON THE STREET"
      >
        {data ? (
          <>
            <p className="dialog-intro">
              {awards.filter((award) => award.unlocked).length} /{" "}
              {awards.length} milestones unlocked from your saved discoveries.
            </p>
            <Achievements cars={data.spots} />
            <DailyChallenges />
          </>
        ) : (
          <p className="muted">
            Your milestones will appear when your collection is available.
          </p>
        )}
      </GameDialog>
      <GameDialog
        open={dialog === "guide"}
        onClose={() => setDialog(null)}
        title="The rarity guide"
        eyebrow="FIELD GUIDE / EVERY DISCOVERY COUNTS"
      >
        <p className="dialog-intro">
          Rarer rides earn more XP. Each unique make, model, and generation
          scores once.
        </p>
        <RarityGuide />
        <div className="guide-formula">
          <Zap size={21} />
          <strong>RARITY × RARITY = XP</strong>
          <p>
            Rarity 1 → 1 XP. Rarity 10 → 100 XP.
            <br />
            Already collected? Keep exploring for a new discovery.
          </p>
        </div>
      </GameDialog>
      <GameDialog
        open={dialog === "briefing"}
        onClose={() => setDialog(null)}
        title="The world is your garage."
        eyebrow="YOUR FIRST MISSION"
      >
        <div className="briefing-mission">
          <span>
            <ScanLine size={30} />
          </span>
          <h3>Find it. Scan it. Reveal it.</h3>
          <p>
            Create a driver pass, head outside, and photograph a real car with
            Hunt. Gemini identifies your discovery, then you reveal its
            collectible card and earn XP.
          </p>
          <p>
            Fill your garage with unique cars. Add friends by Driver Tag and see
            who makes the best discoveries.
          </p>
          <Link
            className="btn w-full"
            href="/login"
            onClick={() => setDialog(null)}
          >
            Start game
            <ArrowRight size={18} />
          </Link>
          <small>
            Photos are used for identification and discarded. Your collectible
            stays.
          </small>
        </div>
      </GameDialog>
      <CarInspection
        car={inspecting ? featured : null}
        onClose={() => setInspecting(false)}
      />
    </section>
  );
}
