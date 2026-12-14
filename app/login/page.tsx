"use client";
import Image from "next/image";
import Link from "next/link";
import { useState, useEffect } from "react";
import {
  GoogleAuthProvider,
  signInWithPopup,
  sendSignInLinkToEmail,
  isSignInWithEmailLink,
  signInWithEmailLink,
} from "firebase/auth";
import { clientAuth } from "@/lib/firebase/client";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  LoaderCircle,
  Mail,
  ShieldCheck,
  Zap,
} from "lucide-react";
async function createSession(token: string) {
  const res = await fetch("/api/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  });
  if (!res.ok)
    throw Error("We couldn’t create your session. Please sign in again.");
}
function loginError(e: unknown) {
  const code = typeof e === "object" && e && "code" in e ? String(e.code) : "";
  if (code === "auth/popup-closed-by-user")
    return "Sign-in window closed. Ready when you are.";
  if (code === "auth/popup-blocked")
    return "Your browser blocked the sign-in window. Allow pop-ups and try again.";
  if (code === "auth/unauthorized-domain")
    return "Sign-in is not available on this domain. Please use rare-rides.vercel.app.";
  if (code === "auth/network-request-failed")
    return "Connection lost. Check your internet and try again.";
  return e instanceof Error
    ? e.message
    : "Sign-in could not finish. Please try again.";
}
export default function Login() {
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [sent, setSent] = useState(false),
    [confirmLink, setConfirmLink] = useState(false);
  const router = useRouter();
  useEffect(() => {
    let active = true;
    async function completeLink() {
      try {
        const auth = clientAuth();
        if (!isSignInWithEmailLink(auth, location.href)) return;
        const email = localStorage.getItem("rare-rides-email");
        if (!email) {
          setConfirmLink(true);
          return;
        }
        setBusy(true);
        const credential = await signInWithEmailLink(
          auth,
          email,
          location.href,
        );
        await createSession(await credential.user.getIdToken());
        localStorage.removeItem("rare-rides-email");
        router.replace("/profile");
      } catch (e) {
        if (active) setMessage(loginError(e));
      } finally {
        if (active) setBusy(false);
      }
    }
    void completeLink();
    return () => {
      active = false;
    };
  }, [router]);
  return (
    <div className="shell login-page">
      <div className="login-art">
        <Image
          src="/images/hero-car.jpg"
          alt="Lamborghini, ready for the next adventure"
          fill
          priority
          sizes="(max-width: 768px) 0px, 50vw"
        />
        <div />
        <section>
          <span className="eyebrow">
            <span className="live-dot" />
            THE REAL WORLD. COLLECTED.
          </span>
          <h1>
            Your next
            <br />
            great story
            <br />
            <span>has wheels.</span>
          </h1>
          <p>
            One photo. A new discovery.
            <br />A garage that’s entirely yours.
          </p>
        </section>
        <span className="login-art-footer">
          GO OUTSIDE. FIND SOMETHING EXTRAORDINARY.
        </span>
      </div>
      <section className="login-form-panel">
        <span className="login-logo">
          <Zap size={27} fill="currentColor" />
        </span>
        <span className="eyebrow text-lime">WELCOME TO RARE RIDES</span>
        <h2>
          {confirmLink ? "Finish your driver pass." : "Your hunt starts here."}
        </h2>
        <p className="muted">
          {confirmLink
            ? "Confirm the email address that received your sign-in link."
            : "Sign in, choose your driver tag, and start turning real cars into your collection."}
        </p>
        {!confirmLink && (
          <>
            <button
              className="btn google-button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setMessage("");
                setSent(false);
                try {
                  const result = await signInWithPopup(
                    clientAuth(),
                    new GoogleAuthProvider(),
                  );
                  await createSession(await result.user.getIdToken());
                  router.push("/profile");
                } catch (e) {
                  setMessage(loginError(e));
                } finally {
                  setBusy(false);
                }
              }}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  fill="#4285f4"
                  d="M22 12.2c0-.7-.1-1.4-.2-2.1H12v4h5.6c-.3 1.3-1 2.4-2.1 3.1v2.6h3.4c2-1.9 3.1-4.5 3.1-7.6Z"
                />
                <path
                  fill="#34a853"
                  d="M12 22c2.8 0 5.2-.9 6.9-2.5l-3.4-2.6c-.9.6-2.1 1-3.5 1-2.7 0-4.9-1.8-5.7-4.2H2.8v2.7C4.5 19.8 8 22 12 22Z"
                />
                <path
                  fill="#fbbc05"
                  d="M6.3 13.7a6 6 0 0 1 0-3.4V7.6H2.8a10 10 0 0 0 0 8.8l3.5-2.7Z"
                />
                <path
                  fill="#ea4335"
                  d="M12 6.1c1.5 0 2.8.5 3.8 1.5l3-3A10 10 0 0 0 2.8 7.6l3.5 2.7C7.1 7.9 9.3 6.1 12 6.1Z"
                />
              </svg>
              Continue with Google
              <ArrowRight size={17} />
            </button>
            <div className="login-divider">
              <span />
              OR USE YOUR EMAIL
              <span />
            </div>
          </>
        )}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const email = String(new FormData(e.currentTarget).get("email"));
            setBusy(true);
            setMessage("");
            setSent(false);
            try {
              if (confirmLink) {
                const credential = await signInWithEmailLink(
                  clientAuth(),
                  email,
                  location.href,
                );
                await createSession(await credential.user.getIdToken());
                localStorage.removeItem("rare-rides-email");
                router.replace("/profile");
              } else {
                await sendSignInLinkToEmail(clientAuth(), email, {
                  url: location.origin + "/login",
                  handleCodeInApp: true,
                });
                localStorage.setItem("rare-rides-email", email);
                setSent(true);
                setMessage(
                  "Check your inbox. Your sign-in link is on its way.",
                );
              }
            } catch (e) {
              setMessage(loginError(e));
            } finally {
              setBusy(false);
            }
          }}
        >
          <label htmlFor="login-email">Email address</label>
          <div className="email-field">
            <Mail size={17} />
            <input
              id="login-email"
              type="email"
              name="email"
              placeholder="you@example.com"
              autoComplete="email"
              required
              disabled={busy}
            />
          </div>
          <button className="btn w-full" disabled={busy}>
            {busy ? (
              <LoaderCircle size={18} className="spin" />
            ) : sent ? (
              <Check size={18} />
            ) : (
              <Mail size={17} />
            )}
            {busy
              ? "Getting you ready…"
              : confirmLink
                ? "Complete sign-in"
                : "Send me a sign-in link"}
            <ArrowRight size={17} />
          </button>
        </form>
        {message && (
          <p
            role="status"
            className={`login-message ${sent ? "text-lime" : "text-red-300"}`}
          >
            {message}
          </p>
        )}
        <p className="login-security">
          <ShieldCheck size={15} />
          Secure sign-in with Firebase. Free to explore.
        </p>
        <Link className="text-link login-back" href="/">
          Back to the streets
          <ArrowRight size={15} />
        </Link>
      </section>
    </div>
  );
}
