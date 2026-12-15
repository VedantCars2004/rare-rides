"use client";
import { useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
export default function Profile({
  name,
  onSaved,
}: {
  name: string;
  onSaved: () => void;
}) {
  const [value, setValue] = useState(name),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [saved, setSaved] = useState(false);
  useEffect(() => setValue(name), [name]);
  return (
    <form
      className="simple-tag-form"
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        setMessage("");
        setSaved(false);
        try {
          const response = await fetch("/api/profile", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: value }),
          });
          const data = await response.json();
          if (!response.ok)
            throw Error(data.error || "Couldn’t save your Driver Tag.");
          setSaved(true);
          setMessage("Driver Tag saved.");
          onSaved();
        } catch (error) {
          setMessage(
            error instanceof Error
              ? error.message
              : "Couldn’t save your Driver Tag.",
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      <label htmlFor="driver-tag">Driver Tag</label>
      <div className="tag-input-row">
        <input
          id="driver-tag"
          name="name"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setSaved(false);
          }}
          required
          minLength={3}
          maxLength={20}
          pattern="[A-Za-z0-9_]+"
          autoComplete="nickname"
          aria-describedby="tag-guidance"
          placeholder="Your name on the leaderboard"
          disabled={busy}
        />
        <button className="btn" disabled={busy || (!!name && value === name)}>
          {busy ? <LoaderCircle size={16} className="spin" /> : "Save"}
        </button>
      </div>
      <p id="tag-guidance">3–20 letters, numbers, or underscores.</p>
      {message && (
        <p
          className={saved ? "simple-success" : "simple-error"}
          role={saved ? "status" : "alert"}
        >
          {message}
        </p>
      )}
    </form>
  );
}
