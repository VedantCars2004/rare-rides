"use client";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft, ShieldCheck } from "lucide-react";
import RequirePlayer from "@/components/RequirePlayer";
import { useGarage } from "@/components/GameProvider";
import Spot from "@/components/Spot";
import { ErrorNotice } from "@/components/GameUI";
export default function HuntPage() {
  return (
    <RequirePlayer>
      <Hunt />
    </RequirePlayer>
  );
}
function Hunt() {
  const { data, loading, error, refresh } = useGarage();
  return (
    <div className="shell page-content hunt-page">
      <Link href="/" className="back-link">
        <ChevronLeft size={16} />
        Back to base
      </Link>
      <div className="page-title">
        <div>
          <p className="eyebrow text-lime">
            OUT IN THE WORLD. INTO YOUR GARAGE.
          </p>
          <h1>
            The hunt is on<span className="text-lime">.</span>
          </h1>
          <p className="muted">Find something that makes you look twice.</p>
        </div>
        <span className="camera-only">
          <ShieldCheck size={15} />
          LIVE CAMERA ONLY
        </span>
      </div>
      {data && !data.displayName ? (
        <div className="empty-state">
          <h2>Every legend needs a name.</h2>
          <p>Choose your driver tag to start collecting cars and earning XP.</p>
          <Link href="/profile" className="btn">
            Create driver tag
            <ArrowUpRight size={18} />
          </Link>
        </div>
      ) : loading && !data ? (
        <div
          className="skeleton scanner-skeleton"
          aria-label="Preparing your scanner"
        />
      ) : (
        <>
          {error && (
            <ErrorNotice
              message={`${error} You can try scanning; a driver tag is required to save a discovery.`}
              retry={() => void refresh()}
            />
          )}
          <Spot />
        </>
      )}
    </div>
  );
}
