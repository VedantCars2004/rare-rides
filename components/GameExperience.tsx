"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useGarage } from "./GameProvider";
import type { Car } from "@/lib/game";
const KEY = "rare-rides-game-preferences-v1";
export const PAINTS = [
  { name: "Acid lime", color: "#c5f65b" },
  { name: "Glacier", color: "#9ee8ed" },
  { name: "Signal orange", color: "#fa8e51" },
  { name: "Pearl", color: "#dfe7ef" },
];
type Preferences = {
  sound: boolean;
  motion: boolean;
  lowGraphics: boolean;
  paint: string;
};
export type GamePanel = "hunt" | "garage" | "friends" | "driver" | "help";
type Sound = "select" | "reveal";
const defaults: Preferences = {
  sound: false,
  motion: true,
  lowGraphics: false,
  paint: PAINTS[0].color,
};
const Context = createContext<{
  preferences: Preferences;
  motion: boolean;
  update: (changes: Partial<Preferences>) => void;
  play: (sound: Sound) => void;
  featured: Car | null;
  feature: (id: string) => void;
  panel: GamePanel | null;
  openPanel: (panel: GamePanel) => void;
  closePanel: () => void;
}>({
  preferences: defaults,
  motion: false,
  update: () => {},
  play: () => {},
  featured: null,
  feature: () => {},
  panel: null,
  openPanel: () => {},
  closePanel: () => {},
});
export function GameExperience({ children }: { children: React.ReactNode }) {
  const { data } = useGarage();
  const [preferences, setPreferences] = useState(defaults),
    [loaded, setLoaded] = useState(false),
    [reduced, setReduced] = useState(true),
    [featuredId, setFeaturedId] = useState("");
  const [panel, setPanel] = useState<GamePanel | null>(null);
  const openPanel = useCallback((next: GamePanel) => setPanel(next), []);
  const closePanel = useCallback(() => setPanel(null), []);
  const audio = useRef<AudioContext | null>(null);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(media.matches);
    const change = () => setReduced(media.matches);
    media.addEventListener("change", change);
    try {
      const value = JSON.parse(localStorage.getItem(KEY) || "null");
      if (value && typeof value === "object")
        setPreferences({
          sound: typeof value.sound === "boolean" ? value.sound : false,
          motion: typeof value.motion === "boolean" ? value.motion : true,
          lowGraphics:
            typeof value.lowGraphics === "boolean" ? value.lowGraphics : false,
          paint: PAINTS.some((p) => p.color === value.paint)
            ? value.paint
            : defaults.paint,
        });
    } catch {}
    setLoaded(true);
    return () => media.removeEventListener("change", change);
  }, []);
  useEffect(() => {
    if (loaded)
      try {
        localStorage.setItem(KEY, JSON.stringify(preferences));
      } catch {}
  }, [preferences, loaded]);
  useEffect(
    () => () => {
      void audio.current?.close().catch(() => {});
    },
    [],
  );
  const play = useCallback(
    (kind: Sound) => {
      if (!preferences.sound) return;
      try {
        const context = audio.current ?? new AudioContext();
        audio.current = context;
        if (context.state === "suspended")
          void context.resume().catch(() => {});
        const tones = kind === "reveal" ? [392, 523.25, 659.25, 783.99] : [360];
        tones.forEach((frequency, index) => {
          const oscillator = context.createOscillator(),
            gain = context.createGain(),
            at = context.currentTime + index * 0.085;
          oscillator.type = "sine";
          oscillator.frequency.value = frequency;
          gain.gain.setValueAtTime(0, at);
          gain.gain.linearRampToValueAtTime(
            kind === "reveal" ? 0.035 : 0.018,
            at + 0.012,
          );
          gain.gain.exponentialRampToValueAtTime(0.001, at + 0.15);
          oscillator.connect(gain);
          gain.connect(context.destination);
          oscillator.start(at);
          oscillator.stop(at + 0.17);
          oscillator.onended = () => {
            oscillator.disconnect();
            gain.disconnect();
          };
        });
      } catch {}
    },
    [preferences.sound],
  );
  const featured =
    data?.spots.find((car) => car.id === featuredId) ?? data?.spots[0] ?? null;
  return (
    <Context.Provider
      value={{
        preferences,
        motion: loaded && preferences.motion && !reduced,
        update: (changes) =>
          setPreferences((current) => ({ ...current, ...changes })),
        play,
        featured,
        feature: setFeaturedId,
        panel,
        openPanel,
        closePanel,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export const useGame = () => useContext(Context);
