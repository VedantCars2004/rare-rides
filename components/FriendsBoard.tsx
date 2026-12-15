"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { LoaderCircle, Plus, X } from "lucide-react";
import { useGame } from "./GameExperience";
import { formatNumber, initials } from "@/lib/game";
import type { LeagueDriver } from "@/lib/league";
export default function FriendsBoard() {
  const { openPanel } = useGame();
  const [rows, setRows] = useState<LeagueDriver[] | null>(null),
    [name, setName] = useState(""),
    [busy, setBusy] = useState(""),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const generation = useRef(0);
  const load = useCallback(async () => {
    const version = ++generation.current;
    try {
      const response = await fetch("/api/leaderboard", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok)
        throw Error(data.error || "Couldn’t load your leaderboard.");
      if (generation.current === version) {
        setRows(data);
        setError("");
      }
    } catch (error) {
      if (generation.current === version)
        setError(
          error instanceof Error
            ? error.message
            : "Couldn’t load your leaderboard.",
        );
    }
  }, []);
  useEffect(() => {
    void load();
    return () => {
      generation.current++;
    };
  }, [load]);
  async function change(method: "POST" | "DELETE", id?: string) {
    setBusy(id || "add");
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/friends", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(method === "POST" ? { name } : { id }),
      });
      const data = await response.json();
      if (!response.ok)
        throw Error(data.error || "Couldn’t update your friends.");
      if (method === "POST") setName("");
      setMessage(method === "POST" ? "Friend added." : "Friend removed.");
      await load();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Couldn’t update your friends.",
      );
    } finally {
      setBusy("");
    }
  }
  return (
    <div className="simple-friends">
      <p className="popup-intro">You and the friends you add, ranked by XP.</p>
      <form
        className="friend-add-row"
        onSubmit={(event) => {
          event.preventDefault();
          void change("POST");
        }}
      >
        <label className="sr-only" htmlFor="friend-tag">
          Friend’s Driver Tag
        </label>
        <input
          id="friend-tag"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Friend’s Driver Tag"
          required
          minLength={3}
          maxLength={20}
          pattern="[A-Za-z0-9_]+"
          autoComplete="off"
          disabled={!!busy}
        />
        <button
          className="btn"
          disabled={!!busy || !name.trim()}
          aria-label="Add friend"
        >
          {busy === "add" ? (
            <LoaderCircle size={18} className="spin" />
          ) : (
            <Plus size={19} />
          )}
          <span>Add</span>
        </button>
      </form>
      {error && (
        <div className="simple-error" role="alert">
          <p>{error}</p>
          {rows === null && (
            <button className="text-link" onClick={() => void load()}>
              Retry
            </button>
          )}
        </div>
      )}
      {message && (
        <p className="simple-success" role="status">
          {message}
        </p>
      )}
      {rows === null && !error ? (
        <p role="status" className="popup-loading">
          Loading your friends…
        </p>
      ) : rows?.length ? (
        <ol className="simple-rankings" aria-label="Friends rankings">
          {rows.map((row, index) => (
            <li key={row.id} className={row.isYou ? "current-player" : ""}>
              <span className="simple-rank">{index + 1}</span>
              <span className="avatar avatar-small">{initials(row.name)}</span>
              <span className="friend-name">
                <strong>{row.name}</strong>
                {row.isYou && <small>You</small>}
              </span>
              <span className="friend-xp">
                {formatNumber(row.points)} <small>XP</small>
              </span>
              {!row.isYou ? (
                <button
                  className="friend-remove"
                  aria-label={`Remove ${row.name}`}
                  disabled={!!busy}
                  onClick={() => void change("DELETE", row.id)}
                >
                  {busy === row.id ? (
                    <LoaderCircle size={15} className="spin" />
                  ) : (
                    <X size={15} />
                  )}
                </button>
              ) : (
                <span className="friend-remove-space" />
              )}
            </li>
          ))}
        </ol>
      ) : (
        rows && (
          <div className="popup-empty">
            <p>Choose your Driver Tag to join the board.</p>
            <button className="text-link" onClick={() => openPanel("driver")}>
              Choose Driver Tag
            </button>
          </div>
        )
      )}
      {rows?.length === 1 && rows[0].isYou && (
        <p className="simple-hint">
          Add a friend above to start the competition.
        </p>
      )}
    </div>
  );
}
