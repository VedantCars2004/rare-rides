"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  Check,
  Focus,
  LoaderCircle,
  RotateCcw,
  ScanLine,
  Sparkles,
  X,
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
  const { play, openPanel } = useGame();
  const heading = useRef<HTMLHeadingElement>(null),
    sounded = useRef<Result | null>(null);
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
    starting.current = false;
    void start();
    return () => {
      active.current = false;
      starting.current = false;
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
  useEffect(() => {
    if (result) {
      heading.current?.focus({ preventScroll: true });
      if (!result.duplicate && sounded.current !== result) {
        sounded.current = result;
        play("reveal");
      }
    }
  }, [result, play]);
  async function start() {
    if (starting.current) return;
    stop();
    starting.current = true;
    const ticket = ++request.current;
    setOpening(true);
    setError("");
    setPhoto(null);
    setResult(null);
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

  if (result)
    return (
      <section
        className={`simple-reveal tier-${tierFor(result.rarity || 1).toLowerCase()} ${result.rarity === 10 && !result.duplicate ? "legendary-reveal" : ""}`}
        aria-live="polite"
      >
        <p className="result-status">
          {result.duplicate ? (
            "ALREADY IN YOUR GARAGE"
          ) : (
            <>
              <Check size={15} />
              Added to Garage
            </>
          )}
        </p>
        <h3 ref={heading} tabIndex={-1}>
          {result.make} {result.model}
        </h3>
        <p className="result-generation">{result.generation_or_years}</p>
        <RarityBadge rarity={result.rarity || 1} />
        {preview && (
          <div className="simple-result-photo">
            <Image
              src={preview}
              alt={`Your capture of ${result.make} ${result.model}`}
              fill
              unoptimized
              sizes="(max-width: 640px) 90vw, 500px"
            />
          </div>
        )}
        <p className="simple-earned">
          +{result.points} <small>XP</small>
        </p>
        {result.duplicate ? (
          <p className="popup-intro">
            You’ve already collected this car. No extra XP this time.
          </p>
        ) : (
          <p className="popup-intro">{result.why}</p>
        )}
        {!result.duplicate &&
          typeof result.previousPoints === "number" &&
          typeof result.totalPoints === "number" &&
          progression(result.totalPoints).level >
            progression(result.previousPoints).level && (
            <p className="simple-level-up">
              <Sparkles size={17} />
              Level {progression(result.totalPoints).level}!
            </p>
          )}
        <div className="simple-result-actions">
          <button className="btn" onClick={() => void start()}>
            <Camera size={17} />
            Hunt again
          </button>
          <button className="btn btn-ghost" onClick={() => openPanel("garage")}>
            My garage
          </button>
        </div>
      </section>
    );
  return (
    <div className="simple-scanner">
      <div className="simple-scanner-status">
        <span className={`live-dot ${camera ? "" : "inactive"}`} />
        {busy
          ? "IDENTIFYING"
          : camera
            ? "SCANNER READY"
            : photo
              ? "CAPTURE READY"
              : opening
                ? "OPENING CAMERA"
                : "CAMERA OFF"}
      </div>
      <div className={`simple-camera-view ${busy ? "is-scanning" : ""}`}>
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
            alt="Your captured car"
            fill
            unoptimized
            sizes="(max-width: 640px) 90vw, 650px"
            className="scanner-preview"
          />
        )}
        {!camera && !preview && (
          <div className="simple-camera-idle">
            {error ? <CameraOff size={35} /> : <Camera size={35} />}
            <p>
              {opening
                ? "Allow camera access to hunt."
                : "Point your camera at a car."}
            </p>
            {!opening && (
              <button className="btn" onClick={() => void start()}>
                {error ? "Try camera again" : "Open camera"}
              </button>
            )}
          </div>
        )}
        <div className="scanner-frame" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </div>
        {camera && (
          <div className="viewport-guidance">
            <Focus size={15} />
            Get the whole car in frame
          </div>
        )}
        {busy && (
          <div className="scan-loading" role="status">
            <LoaderCircle size={32} className="spin" />
            <p aria-live="polite">{messages[step]}</p>
          </div>
        )}
      </div>
      {camera ? (
        <div className="simple-capture-controls">
          <button
            className="icon-button"
            aria-label="Cancel camera"
            onClick={stop}
          >
            <X size={20} />
          </button>
          <button
            className="shutter"
            aria-label="Capture car photo"
            disabled={capturing}
            onClick={() => void capture()}
          >
            <span>
              {capturing && <LoaderCircle size={22} className="spin" />}
            </span>
          </button>
          <span className="control-spacer" />
        </div>
      ) : photo ? (
        <form onSubmit={submit} className="simple-scan-form">
          <details>
            <summary>Add a car-name hint (optional)</summary>
            <label className="sr-only" htmlFor="car-hint">
              Car-name hint
            </label>
            <input
              id="car-hint"
              name="name"
              maxLength={80}
              placeholder="e.g. Porsche 911"
              disabled={busy}
            />
          </details>
          <div className="simple-review-actions">
            <button
              type="button"
              className="btn btn-ghost"
              disabled={busy}
              onClick={() => void start()}
            >
              <RotateCcw size={16} />
              Retake
            </button>
            <button className="btn" disabled={busy}>
              {busy ? (
                <LoaderCircle size={17} className="spin" />
              ) : (
                <ScanLine size={17} />
              )}
              {busy ? "Identifying…" : "Identify car"}
            </button>
          </div>
        </form>
      ) : opening ? (
        <button className="text-link simple-camera-cancel" onClick={stop}>
          Cancel
        </button>
      ) : null}
      {error && (
        <p className="simple-error" role="alert">
          {error}
        </p>
      )}
      <p className="simple-hint camera-privacy">
        Photos are used for identification, then discarded.
      </p>
    </div>
  );
}
