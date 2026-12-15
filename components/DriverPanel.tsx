"use client";
import { useEffect, useState } from "react";
import { LogOut, Maximize2, Minimize2 } from "lucide-react";
import Profile from "./Profile";
import { useUser } from "./AuthProvider";
import { useGarage } from "./GameProvider";
import { useGame } from "./GameExperience";
export default function DriverPanel({
  onboarding = false,
}: {
  onboarding?: boolean;
}) {
  const { data, error, refresh } = useGarage(),
    { logout } = useUser(),
    { preferences, update } = useGame();
  const [fullscreen, setFullscreen] = useState(false),
    [message, setMessage] = useState("");
  useEffect(() => {
    const change = () => setFullscreen(!!document.fullscreenElement);
    change();
    document.addEventListener("fullscreenchange", change);
    return () => document.removeEventListener("fullscreenchange", change);
  }, []);
  async function toggleFullscreen() {
    setMessage("");
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen)
        await document.documentElement.requestFullscreen();
      else throw Error();
    } catch {
      setMessage(
        "Fullscreen isn’t available here. Try adding Rare Rides to your phone’s home screen.",
      );
    }
  }
  return (
    <div className="simple-driver">
      {onboarding && (
        <p className="popup-intro">Choose a name to start collecting.</p>
      )}
      {error && (
        <p className="simple-error" role="alert">
          Your saved tag couldn’t load.{" "}
          <button className="text-link" onClick={() => void refresh()}>
            Retry
          </button>
        </p>
      )}
      <Profile name={data?.displayName || ""} onSaved={() => void refresh()} />
      {!onboarding && (
        <>
          <div className="simple-setting">
            <span>Sound</span>
            <button
              className={`setting-toggle ${preferences.sound ? "enabled" : ""}`}
              data-silent
              aria-label="Interface sound"
              aria-pressed={preferences.sound}
              onClick={() => update({ sound: !preferences.sound })}
            >
              {preferences.sound ? "On" : "Off"}
            </button>
          </div>
          <div className="simple-setting">
            <span>Motion</span>
            <button
              className={`setting-toggle ${preferences.motion ? "enabled" : ""}`}
              aria-label="Ambient motion"
              aria-pressed={preferences.motion}
              onClick={() => update({ motion: !preferences.motion })}
            >
              {preferences.motion ? "On" : "Off"}
            </button>
          </div>
          <details className="extra-options">
            <summary>More options</summary>
            <div className="simple-setting">
              <span>Lightweight graphics</span>
              <button
                className={`setting-toggle ${preferences.lowGraphics ? "enabled" : ""}`}
                aria-label="Lightweight graphics"
                aria-pressed={preferences.lowGraphics}
                onClick={() =>
                  update({ lowGraphics: !preferences.lowGraphics })
                }
              >
                {preferences.lowGraphics ? "On" : "Off"}
              </button>
            </div>
            <button
              className="text-link"
              onClick={() => void toggleFullscreen()}
            >
              {fullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
              {fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            </button>
            {message && (
              <p className="simple-notice" role="status">
                {message}
              </p>
            )}
          </details>
          <button
            className="text-link simple-signout"
            onClick={() => void logout()}
          >
            <LogOut size={15} />
            Sign out
          </button>
        </>
      )}
    </div>
  );
}
