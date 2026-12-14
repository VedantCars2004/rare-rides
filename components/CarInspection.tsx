"use client";
import { useRouter } from "next/navigation";
import { Check, Flag, ScanLine, Zap } from "lucide-react";
import GameDialog from "./GameDialog";
import { CarSilhouette, RarityBadge } from "./GameUI";
import { useGame } from "./GameExperience";
import { spottedDate, type Car } from "@/lib/game";
export default function CarInspection({
  car,
  onClose,
}: {
  car: Car | null;
  onClose: () => void;
}) {
  const { feature, featured } = useGame(),
    router = useRouter();
  return (
    <GameDialog
      open={!!car}
      onClose={onClose}
      title={car ? `${car.make} ${car.model}` : "Vehicle details"}
      eyebrow="COLLECTION / VEHICLE DOSSIER"
      className={
        car
          ? `vehicle-dossier tier-${car.rarity === 10 ? "legendary" : car.rarity >= 8 ? "exotic" : car.rarity >= 6 ? "rare" : car.rarity >= 3 ? "uncommon" : "common"}`
          : ""
      }
    >
      {car && (
        <>
          <div className="dossier-top">
            <RarityBadge rarity={car.rarity} />
            <strong>
              {car.rarity}
              <small> / 10 RARITY</small>
            </strong>
          </div>
          <CarSilhouette make={car.make} />
          <p className="dossier-generation">
            {car.generation_or_years || "Generation unidentified"}
          </p>
          <div className="dossier-earned">
            <Zap size={21} />
            {car.points} XP <span>earned on discovery</span>
          </div>
          <p className="dossier-description">{car.why}</p>
          <div className="dossier-date">
            <Flag size={14} />
            {spottedDate(car.createdAt)
              ? `Discovered ${spottedDate(car.createdAt)}`
              : "Saved in your collection"}
          </div>
          <button
            className="btn w-full"
            onClick={() => {
              feature(car.id);
              onClose();
              router.push("/");
            }}
          >
            {featured?.id === car.id ? (
              <Check size={17} />
            ) : (
              <ScanLine size={17} />
            )}
            {featured?.id === car.id
              ? "Return to your showroom"
              : "Display in showroom"}
          </button>
          <p className="settings-footnote">
            Original stylized illustration. Your capture is not stored, and the
            showroom model does not recreate the photographed vehicle.
          </p>
        </>
      )}
    </GameDialog>
  );
}
