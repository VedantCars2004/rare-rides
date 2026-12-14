"use client";
import { useCallback, useEffect, useState } from "react";
import { LoaderCircle, UserPlus, Users, X } from "lucide-react";
import { initials } from "@/lib/game";
import type { LeagueDriver } from "@/lib/league";
export default function Friends({ onChanged }: { onChanged: () => void }) {
  const [friends, setFriends] = useState<LeagueDriver[] | null>(null),
    [name, setName] = useState(""),
    [busy, setBusy] = useState(""),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/friends", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw Error(data.error || "Unable to load friends.");
      setFriends(data);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load friends.");
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  async function change(method: "POST" | "DELETE", id?: string) {
    setBusy(id || "adding");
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
        throw Error(data.error || "Could not update your friend list.");
      setMessage(
        method === "POST"
          ? "Driver added to your leaderboard."
          : "Driver removed from your leaderboard.",
      );
      if (method === "POST") setName("");
      // Refresh rankings even if the optional friend-list refresh fails.
      onChanged();
      await load();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not update your friend list.",
      );
    } finally {
      setBusy("");
    }
  }
  return (
    <section className="friends-panel panel" aria-labelledby="friends-title">
      <div className="friends-heading">
        <div>
          <span className="eyebrow text-lime">
            <Users size={14} />
            YOUR CREW. YOUR COMPETITION.
          </span>
          <h2 id="friends-title">Add your friends.</h2>
          <p className="muted">
            Only you and drivers you add appear on your board. Adding someone
            changes your leaderboard only.
          </p>
        </div>
        <span className="friends-count">
          {friends
            ? `${friends.length} ${friends.length === 1 ? "friend" : "friends"}`
            : "Loading friends…"}
        </span>
      </div>
      <form
        className="friend-add-form"
        onSubmit={(e) => {
          e.preventDefault();
          void change("POST");
        }}
      >
        <div>
          <label htmlFor="friend-tag">Friend’s Driver Tag</label>
          <input
            id="friend-tag"
            name="name"
            placeholder="Their exact Driver Tag"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            minLength={3}
            maxLength={20}
            pattern="[A-Za-z0-9_]+"
            autoComplete="off"
            aria-describedby="friend-tag-help"
            disabled={!!busy}
          />
          <p id="friend-tag-help" className="muted">
            Ask your friend to share the Driver Tag on their profile.
          </p>
        </div>
        <button className="btn" disabled={!!busy || !name.trim()}>
          {busy === "adding" ? (
            <LoaderCircle size={17} className="spin" />
          ) : (
            <UserPlus size={17} />
          )}
          {busy === "adding" ? "Adding…" : "Add friend"}
        </button>
      </form>
      {error && (
        <div className="friend-feedback" role="alert">
          <p>{error}</p>
          {friends === null && (
            <button
              className="text-link"
              type="button"
              onClick={() => void load()}
            >
              Try again
            </button>
          )}
        </div>
      )}
      {message && (
        <p className="friend-success" role="status">
          {message}
        </p>
      )}
      {friends?.length ? (
        <ul className="friends-list" aria-label="Added friends">
          {friends.map((friend) => (
            <li key={friend.id}>
              <span className="avatar avatar-small">
                {initials(friend.name)}
              </span>
              <strong>{friend.name}</strong>
              <button
                type="button"
                className="friend-remove"
                aria-label={`Remove ${friend.name}`}
                disabled={!!busy}
                onClick={() => void change("DELETE", friend.id)}
              >
                {busy === friend.id ? (
                  <LoaderCircle size={14} className="spin" />
                ) : (
                  <X size={14} />
                )}
                <span>Remove</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        friends && (
          <p className="friends-empty">
            Your crew starts with you. Add a friend above to start the
            competition.
          </p>
        )
      )}
    </section>
  );
}
