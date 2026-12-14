"use client";
import { useEffect, useState } from "react";
import { ArrowRight, Check, LoaderCircle, PencilLine } from "lucide-react";
export default function Profile({
  name,
  onSaved,
}: {
  name: string;
  onSaved: () => void;
}) {
  const [message, setMessage] = useState(""),
    [value, setValue] = useState(name),
    [busy, setBusy] = useState(false),
    [saved, setSaved] = useState(false);
  useEffect(() => setValue(name), [name]);
  return (
    <form
      className="panel profile-form"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setMessage("");
        setSaved(false);
        try {
          const r = await fetch("/api/profile", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: value }),
          });
          const j = await r.json();
          if (!r.ok) throw Error(j.error || "Unable to save your driver tag.");
          setMessage("Driver tag saved. Make a name for yourself.");
          setSaved(true);
          onSaved();
        } catch (e) {
          setMessage(
            e instanceof Error
              ? e.message
              : "Unable to save. Please try again.",
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      <span className="eyebrow text-lime">
        <PencilLine size={14} />
        YOUR RACING IDENTITY
      </span>
      <h2>{name ? "Make it your own." : "Every legend needs a name."}</h2>
      <p className="muted">
        {name
          ? "Your driver tag appears in your garage and on the leaderboard."
          : "Choose your driver tag. This is how the streets will know you."}
      </p>
      <label htmlFor="driver-tag">Driver Tag</label>
      <input
        id="driver-tag"
        name="name"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setSaved(false);
        }}
        required
        minLength={3}
        maxLength={20}
        pattern="[A-Za-z0-9_]+"
        autoComplete="nickname"
        aria-describedby="tag-guidance"
        placeholder="Your legend starts here"
      />
      <p id="tag-guidance" className="muted text-xs">
        3–20 letters, numbers, or underscores. One unique name. All yours.
      </p>
      <button className="btn" disabled={busy || (!!name && value === name)}>
        {busy ? (
          <LoaderCircle size={17} className="spin" />
        ) : saved ? (
          <Check size={17} />
        ) : null}
        {busy ? "Saving…" : name ? "Save driver tag" : "Claim driver tag"}
        <ArrowRight size={17} />
      </button>
      {message && (
        <p
          className={saved ? "text-lime text-sm" : "text-red-300 text-sm"}
          role={saved ? "status" : "alert"}
        >
          {message}
        </p>
      )}
    </form>
  );
}
