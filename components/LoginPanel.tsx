"use client";
import { useEffect, useRef, useState } from "react";
import {
  GoogleAuthProvider,
  isSignInWithEmailLink,
  sendSignInLinkToEmail,
  signInWithEmailLink,
  signInWithPopup,
} from "firebase/auth";
import { LoaderCircle, Mail } from "lucide-react";
import { clientAuth } from "@/lib/firebase/client";
async function session(token: string) {
  const response = await fetch("/api/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  });
  if (!response.ok)
    throw Error("Couldn’t open your session. Please sign in again.");
}
function messageFor(error: unknown) {
  const code =
    error && typeof error === "object" && "code" in error
      ? String(error.code)
      : "";
  if (code === "auth/popup-closed-by-user")
    return "Sign-in closed. Try again when you’re ready.";
  if (code === "auth/popup-blocked")
    return "Allow pop-ups in your browser, then try again.";
  if (code === "auth/network-request-failed")
    return "Check your connection and try again.";
  return error instanceof Error
    ? error.message
    : "Couldn’t sign in. Please try again.";
}
function finish() {
  try {
    localStorage.removeItem("rare-rides-email");
  } catch {}
  history.replaceState(history.state, "", "/");
}
export default function LoginPanel() {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [confirm, setConfirm] = useState(false),
    [sent, setSent] = useState(false);
  const emailTask = useRef<Promise<void> | null>(null);
  useEffect(() => {
    let alive = true;
    try {
      const auth = clientAuth();
      if (isSignInWithEmailLink(auth, location.href)) {
        let email = "";
        try {
          email = localStorage.getItem("rare-rides-email") || "";
        } catch {}
        if (!email) {
          setConfirm(true);
          return;
        }
        setBusy(true);
        if (!emailTask.current)
          emailTask.current = (async () => {
            const credential = await signInWithEmailLink(
              auth,
              email,
              location.href,
            );
            await session(await credential.user.getIdToken());
            finish();
          })();
        emailTask.current
          .catch((error) => {
            if (alive) setMessage(messageFor(error));
          })
          .finally(() => {
            if (alive) setBusy(false);
          });
      }
    } catch (error) {
      setMessage(messageFor(error));
    }
    return () => {
      alive = false;
    };
  }, []);
  async function google() {
    setBusy(true);
    setMessage("");
    try {
      const credential = await signInWithPopup(
        clientAuth(),
        new GoogleAuthProvider(),
      );
      await session(await credential.user.getIdToken());
      finish();
    } catch (error) {
      setMessage(messageFor(error));
    } finally {
      setBusy(false);
    }
  }
  async function email(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const address = String(new FormData(event.currentTarget).get("email"));
    setBusy(true);
    setMessage("");
    setSent(false);
    try {
      if (confirm) {
        const credential = await signInWithEmailLink(
          clientAuth(),
          address,
          location.href,
        );
        await session(await credential.user.getIdToken());
        finish();
      } else {
        await sendSignInLinkToEmail(clientAuth(), address, {
          url: location.origin + "/?open=hunt",
          handleCodeInApp: true,
        });
        try {
          localStorage.setItem("rare-rides-email", address);
        } catch {}
        setSent(true);
        setMessage("Check your inbox for your sign-in link.");
      }
    } catch (error) {
      setMessage(messageFor(error));
    } finally {
      setBusy(false);
    }
  }
  const form = (
    <form className="simple-email-form" onSubmit={email}>
      <label htmlFor="login-email">
        {confirm ? "Confirm your email" : "Email address"}
      </label>
      <input
        id="login-email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        required
        disabled={busy}
      />
      <button className="btn w-full" disabled={busy}>
        {busy ? (
          <LoaderCircle size={17} className="spin" />
        ) : (
          <Mail size={17} />
        )}
        {confirm ? "Complete sign-in" : "Send sign-in link"}
      </button>
    </form>
  );
  return (
    <div className="simple-login">
      <p className="popup-intro">
        Sign in to save your cars and play with friends.
      </p>
      {!confirm && (
        <button
          className="btn google-button"
          disabled={busy}
          onClick={() => void google()}
        >
          {busy ? (
            <LoaderCircle size={18} className="spin" />
          ) : (
            <span className="google-letter" aria-hidden="true">
              G
            </span>
          )}
          Continue with Google
        </button>
      )}
      {confirm ? (
        form
      ) : (
        <details className="email-option">
          <summary>Use email instead</summary>
          {form}
        </details>
      )}
      {message && (
        <p
          className={sent ? "simple-success" : "simple-error"}
          role={sent ? "status" : "alert"}
        >
          {message}
        </p>
      )}
    </div>
  );
}
