"use client";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Camera,
  CameraOff,
  Check,
  CheckCheck,
  Focus,
  LoaderCircle,
  RotateCcw,
  ScanLine,
  ShieldCheck,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { useGarage } from "./GameProvider";
import { RarityBadge } from "./GameUI";
import { useGame } from "./GameExperience";
import { progression, tierFor, type Car } from "@/lib/game";
type Result = Car & {
  duplicate?: boolean;
  previousPoints?: number;
  totalPoints?: number;
};
const messages = [
  "Reading the vehicle’s details…",
  "Identifying make and model…",
  "Assessing rarity in the wild…",
  "Checking your collection…",
];
export default function Spot() {
  const video = useRef<HTMLVideoElement>(null),
    stream = useRef<MediaStream | null>(null),
    active = useRef(true),
    request = useRef(0),
    starting = useRef(false);
  const { refresh } = useGarage();
  const { play } = useGame();
  const [revealed, setRevealed] = useState(false);
  const [photo, setPhoto] = useState<Blob | null>(null),
    [preview, setPreview] = useState(""),
    [camera, setCamera] = useState(false),
    [opening, setOpening] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [result, setResult] = useState<Result | null>(null),
    [step, setStep] = useState(0),
    [capturing, setCapturing] = useState(false);
  const stop = useCallback(() => {
    request.current++;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
    starting.current = false;
    setCamera(false);
    setOpening(false);
  }, []);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      request.current++;
      stream.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);
  useEffect(() => {
    if (!photo) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);
  useEffect(() => {
    if (!busy) return;
    setStep(0);
    const timer = setInterval(
      () => setStep((s) => Math.min(s + 1, messages.length - 1)),
      5500,
    );
    return () => clearInterval(timer);
  }, [busy]);
  async function start() {
    if (starting.current) return;
    stop();
    starting.current = true;
    const ticket = ++request.current;
    setOpening(true);
    setError("");
    setPhoto(null);
    setResult(null);
    setRevealed(false);
    try {
      if (!navigator.mediaDevices?.getUserMedia)
        throw Error(
          "Your browser needs HTTPS and camera support. Open Rare Rides in Safari or Chrome over a secure connection.",
        );
      const media = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1600 },
          height: { ideal: 1200 },
        },
        audio: false,
      });
      if (!active.current || ticket !== request.current) {
        media.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = media;
      if (!video.current)
        throw Error("The scanner could not open. Please try again.");
      video.current.srcObject = media;
      await video.current.play();
      if (active.current && ticket === request.current) {
        setCamera(true);
        setOpening(false);
        starting.current = false;
      }
    } catch (e) {
      if (!active.current || ticket !== request.current) return;
      stop();
      const message =
        e instanceof DOMException && e.name === "NotAllowedError"
          ? "Camera access is off. Allow camera access in your browser’s site settings, then try again."
          : e instanceof DOMException && e.name === "NotFoundError"
            ? "No camera found. Open Rare Rides on a device with a camera."
            : e instanceof DOMException && e.name === "NotReadableError"
              ? "Your camera is busy. Close other camera apps and try again."
              : e instanceof Error
                ? e.message
                : "The camera could not start. Please try again.";
      setError(message);
    }
  }
  async function capture() {
    setCapturing(true);
    setError("");
    try {
      const v = video.current;
      if (!v?.videoWidth)
        throw Error("The camera is still warming up. Try again in a moment.");
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 1200 / Math.max(v.videoWidth, v.videoHeight));
      canvas.width = Math.round(v.videoWidth * scale);
      canvas.height = Math.round(v.videoHeight * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) throw Error("Photo capture is unavailable in this browser.");
      ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (b) =>
            b
              ? resolve(b)
              : reject(Error("Could not capture your photo. Try again.")),
          "image/jpeg",
          0.85,
        ),
      );
      if (!active.current) return;
      if (blob.size > 4 * 1024 * 1024)
        throw Error("This capture is too large. Please retake the photo.");
      setPhoto(blob);
      stop();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Capture failed. Please try again.",
      );
    } finally {
      if (active.current) setCapturing(false);
    }
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!photo || busy) return;
    setBusy(true);
    setError("");
    try {
      const form = new FormData(e.currentTarget);
      form.set("photo", photo, "sighting.jpg");
      const response = await fetch("/api/submit", {
        method: "POST",
        body: form,
      });
      const json = await response.json().catch(() => ({
        error: "The scanner returned an unexpected response. Please try again.",
      }));
      if (response.status === 409) {
        if (active.current) setResult({ ...json, duplicate: true, points: 0 });
        return;
      }
      if (!response.ok)
        throw Error(
          json.error ||
            "The scan could not finish. Your photo is ready to try again.",
        );
      if (active.current) setResult(json);
      void refresh();
    } catch (e) {
      if (active.current)
        setError(
          e instanceof Error ? e.message : "Connection lost. Please try again.",
        );
    } finally {
      if (active.current) setBusy(false);
    }
  }
  function reset() {
    stop();
    setPhoto(null);
    setResult(null);
    setRevealed(false);
    setError("");
  }
  if (result && !result.duplicate && !revealed)
    return (
      <section className="discovery-lock" aria-live="polite">
        <p className="eyebrow">DISCOVERY SECURED</p>
        <h2>One for the collection.</h2>
        <p>Your sighting is saved. Open the card to meet your newest ride.</p>
        <div className="sealed-collectible" aria-hidden="true">
          <Sparkles />
          <span>RARE / RIDES</span>
        </div>
        <button
          type="button"
          className="btn"
          data-silent
          onClick={() => {
            setRevealed(true);
            play("reveal");
          }}
        >
          <Sparkles size={19} />
          Reveal discovery
          <ArrowRight size={18} />
        </button>
        <small>
          Already saved to your garage. No additional action is needed to keep
          it.
        </small>
      </section>
    );
  if (result)
    return (
      <section
        className={`reveal tier-${tierFor(result.rarity || 1).toLowerCase()} ${result.rarity === 10 && !result.duplicate ? "legendary-reveal" : ""}`}
        aria-live="polite"
      >
        <div className="reveal-heading">
          <span className="reveal-symbol">
            {result.duplicate ? (
              <CheckCheck size={29} />
            ) : (
              <Sparkles size={29} />
            )}
          </span>
          <p className="eyebrow">
            {result.duplicate
              ? "ALREADY IN YOUR GARAGE"
              : "NEW DISCOVERY UNLOCKED"}
          </p>
          <h2>
            {result.duplicate ? "A familiar face." : "Now that’s a find."}
          </h2>
          <p className="muted">
            {result.duplicate
              ? "You’ve collected this car before. No additional XP is awarded."
              : "One more story for your collection."}
          </p>
        </div>
        {!result.duplicate &&
          typeof result.previousPoints === "number" &&
          typeof result.totalPoints === "number" &&
          progression(result.totalPoints).level >
            progression(result.previousPoints).level && (
            <div className="reward-level-up">
              <Sparkles size={20} />
              <span>LEVEL UP</span>
              <strong>Level {progression(result.totalPoints).level}</strong>
            </div>
          )}
        <article className="reveal-card">
          <div className="reveal-card-top">
            <RarityBadge rarity={result.rarity || 1} />
            {result.rarity && (
              <span>
                {result.rarity}
                <small> / 10</small>
              </span>
            )}
          </div>
          {preview && (
            <div className="reveal-photo">
              <Image
                src={preview}
                alt={`Your capture of ${result.make || "the car"} ${result.model || ""}`}
                fill
                unoptimized
                sizes="(max-width: 640px) 100vw, 480px"
              />
            </div>
          )}
          <div className="reveal-details">
            <p className="eyebrow muted">
              {result.make || "PREVIOUS DISCOVERY"}
            </p>
            <h3>{result.model || "Already collected"}</h3>
            <p className="muted">{result.generation_or_years}</p>
            <div className="reveal-xp">
              <Zap size={23} fill="currentColor" />+{result.points}{" "}
              <small>XP</small>
            </div>
            <p className="reveal-description">{result.why}</p>
            <div className="added-confirmation">
              <Check size={16} />
              {result.duplicate ? "Already in your garage" : "Added to Garage"}
            </div>
          </div>
        </article>
        <div className="reveal-actions">
          <button
            className="btn"
            onClick={() => {
              reset();
              void start();
            }}
          >
            <ScanLine size={18} />
            Continue hunting
            <ArrowRight size={17} />
          </button>
          <Link href="/garage" className="btn btn-ghost">
            View garage
            <ArrowUpRight size={17} />
          </Link>
        </div>
      </section>
    );
  return (
    <div className="scanner-layout">
      <section className="scanner-panel">
        <div className="scanner-toolbar">
          <span>
            <span className={`live-dot ${camera ? "" : "inactive"}`} />
            {busy
              ? "ANALYZING CAPTURE"
              : camera
                ? "SCANNER READY"
                : photo
                  ? "CAPTURE READY"
                  : opening
                    ? "CONNECTING CAMERA"
                    : "SCANNER STANDBY"}
          </span>
          <span>RR / V.01</span>
        </div>
        <div
          className={`scanner-viewport ${camera ? "is-live" : ""} ${busy ? "is-scanning" : ""}`}
        >
          <video
            ref={video}
            muted
            playsInline
            className={camera ? "scanner-video" : "scanner-video invisible"}
            aria-label="Live camera preview"
          />
          {preview && (
            <Image
              src={preview}
              alt="Your captured vehicle, ready for identification"
              fill
              unoptimized
              sizes="(max-width: 768px) 100vw, 800px"
              className="scanner-preview"
            />
          )}
          {!camera && !preview && (
            <div className="scanner-idle">
              <div className="scanner-idle-icon">
                {error ? <CameraOff size={41} /> : <ScanLine size={43} />}
              </div>
              <h2>
                {opening
                  ? "Opening your camera…"
                  : error
                    ? "Let’s get you back on the hunt."
                    : "Something extraordinary is out there."}
              </h2>
              <p>
                {opening
                  ? "Allow camera access when your browser asks."
                  : "Get the whole car in frame. We’ll take it from there."}
              </p>
              {!opening && (
                <button className="btn" onClick={() => void start()}>
                  <Camera size={18} />
                  {error ? "Try camera again" : "Enable camera"}
                  <ArrowUpRight size={17} />
                </button>
              )}
            </div>
          )}
          <div className="scanner-frame" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            {(camera || busy) && <span className="scan-beam" />}
          </div>
          {camera && (
            <div className="viewport-guidance">
              <Focus size={16} />
              Frame the full vehicle
            </div>
          )}
          {busy && (
            <div className="scan-loading" role="status">
              <span className="scanning-orbit">
                <ScanLine size={32} />
              </span>
              <h3>Finding your next collectible.</h3>
              <p aria-live="polite">{messages[step]}</p>
              <span className="scan-dots">
                <i />
                <i />
                <i />
              </span>
            </div>
          )}
        </div>
        <div className="scanner-controls">
          {camera ? (
            <>
              <button
                onClick={() => {
                  stop();
                  setPhoto(null);
                }}
                className="icon-button"
                aria-label="Cancel camera"
              >
                <X size={22} />
              </button>
              <button
                className="shutter"
                aria-label="Capture car photo"
                disabled={capturing}
                onClick={() => void capture()}
              >
                <span>
                  {capturing && <LoaderCircle size={23} className="spin" />}
                </span>
              </button>
              <span className="control-spacer" />
            </>
          ) : photo ? (
            <>
              <button
                className="btn btn-ghost"
                disabled={busy}
                onClick={() => void start()}
              >
                <RotateCcw size={16} />
                Retake
              </button>
              <span className="muted text-xs">
                {busy
                  ? "Keep this page open while your discovery is saved."
                  : "Looking good? Identify your ride below."}
              </span>
            </>
          ) : (
            <>
              <span className="muted text-xs">
                A real photo. A real discovery.
              </span>
              {opening && (
                <button className="text-link" onClick={stop}>
                  Cancel
                  <X size={15} />
                </button>
              )}
            </>
          )}
        </div>
      </section>
      <aside className="scanner-sidebar">
        <form className="panel scan-form" onSubmit={submit}>
          <span className="eyebrow text-lime">THE DISCOVERY LAB</span>
          <h2>
            See it. Scan it.
            <br />
            Collect it.
          </h2>
          <p className="muted text-sm">
            Gemini identifies your car from your photo and estimates its rarity.
          </p>
          <label htmlFor="car-hint">
            Know the car? <span className="muted font-normal">Optional</span>
          </label>
          <input
            id="car-hint"
            name="name"
            maxLength={80}
            placeholder="e.g. Porsche 911"
            disabled={busy}
          />
          <button className="btn w-full" disabled={!photo || busy}>
            {busy ? (
              <LoaderCircle size={18} className="spin" />
            ) : (
              <ScanLine size={18} />
            )}
            {busy ? "Scanning your discovery…" : "Identify & collect"}
            {!busy && <ArrowRight size={17} />}
          </button>
          {photo && !busy && (
            <button
              type="button"
              className="text-link cancel-capture"
              onClick={reset}
            >
              Discard capture
              <X size={14} />
            </button>
          )}
          <p className="scan-privacy">
            <ShieldCheck size={15} />
            Photos are sent for AI identification, then discarded by Rare Rides.
            Your collectible stays.
          </p>
        </form>
        <div className="scanner-tips">
          <h3>A better shot. A better spot.</h3>
          <p>
            <span>01</span>Capture the full car in good light.
          </p>
          <p>
            <span>02</span>Real cars only. No screenshots or toys.
          </p>
          <p>
            <span>03</span>Unique cars earn XP once. Keep exploring.
          </p>
          <p>
            <span>04</span>Stay safe and respect private property.
          </p>
        </div>
      </aside>
      {error && (
        <div role="alert" className="error-notice scanner-error">
          <CameraOff size={20} />
          <div>
            <strong>Scanner needs a moment.</strong>
            <p>{error}</p>
          </div>
        </div>
      )}
    </div>
  );
}
