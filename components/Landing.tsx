import Link from "next/link";
import Image from "next/image";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Camera,
  Check,
  ChevronRight,
  Compass,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import { RarityGuide, SectionHeading } from "./GameUI";
import LeaderboardPreview from "./LeaderboardPreview";
export default function Landing() {
  return (
    <>
      <section className="hero">
        <Image
          src="/images/hero-car.jpg"
          alt="White Lamborghini on a mountain road"
          fill
          priority
          sizes="100vw"
          className="hero-image"
        />
        <div className="hero-shade" />
        <div className="shell hero-inner">
          <div className="hero-copy">
            <span className="hero-kicker">
              <span className="live-dot" /> YOUR NEXT DISCOVERY IS OUT THERE
            </span>
            <h1>
              THE WORLD
              <br />
              IS YOUR
              <br />
              <span>GARAGE.</span>
            </h1>
            <p>
              Spot rare cars. Collect legendary rides.
              <br className="hidden sm:block" /> Rule the leaderboard.
            </p>
            <div className="hero-actions">
              <Link href="/login" className="btn">
                <ScanLine size={19} />
                Start Hunting
                <ArrowUpRight size={19} />
              </Link>
              <a href="#how-it-works" className="btn btn-ghost">
                How it works
                <ArrowDown size={17} />
              </a>
            </div>
            <div className="hero-footnote">
              <span>
                <Check size={13} />
                Free to play
              </span>
              <span>
                <Check size={13} />
                Real cars. Real discoveries.
              </span>
            </div>
          </div>
          <div className="hero-float float-rarity">
            <span className="float-icon">
              <Sparkles size={20} />
            </span>
            <div>
              <span className="eyebrow">A RARE FIND</span>
              <strong>Chase the extraordinary.</strong>
            </div>
          </div>
          <div className="hero-float float-xp">
            <span className="float-icon">
              <Zap size={22} fill="currentColor" />
            </span>
            <div>
              <strong>Up to 100 XP.</strong>
              <span>Per unique discovery.</span>
            </div>
          </div>
          <div className="hero-coordinate">
            <span />
            <span>LESS SCROLLING. MORE SPOTTING.</span>
            <ArrowDown size={16} />
          </div>
        </div>
      </section>
      <div className="game-strip">
        <div className="shell">
          <span>
            <Compass size={16} />
            EXPLORE YOUR WORLD
          </span>
          <span>
            <Camera size={16} />
            SPOT SOMETHING SPECIAL
          </span>
          <span>
            <CarIcon />
            BUILD YOUR COLLECTION
          </span>
          <span>
            <Trophy size={16} />
            EARN YOUR PLACE
          </span>
        </div>
      </div>
      <div className="shell landing-content">
        <section id="how-it-works" className="section-block">
          <SectionHeading
            eyebrow="THE HUNT IS SIMPLE"
            title="Great cars. Even better discoveries."
          />
          <p className="section-intro">
            Turn that “wait, what car is that?” moment into your next
            collectible.
          </p>
          <div className="steps-grid">
            {[
              {
                n: "01",
                icon: Compass,
                title: "Get out. Look around.",
                text: "The streets are full of stories. Find a car that makes you stop and look.",
              },
              {
                n: "02",
                icon: ScanLine,
                title: "Point. Snap. Discover.",
                text: "Open the live scanner. Gemini identifies the make, model, and rarity from your photo.",
              },
              {
                n: "03",
                icon: Trophy,
                title: "Claim your next collectible.",
                text: "Earn XP for each unique car. Grow your garage and compete with your friends.",
              },
            ].map(({ n, icon: Icon, title, text }) => (
              <article className="step-card" key={n}>
                <div className="step-top">
                  <span className="step-icon">
                    <Icon size={25} />
                  </span>
                  <span className="step-number">{n}</span>
                </div>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </section>
        <section className="section-block">
          <SectionHeading
            eyebrow="BUILT FOR THE THRILL OF THE FIND"
            title="Some cars stop you in your tracks."
            href="/login"
            action="Start your collection"
          />
          <div className="showcase-grid">
            <Showcase
              image="/images/porsche.jpg"
              make="PORSCHE"
              model="An icon around every corner."
              label="THE ENTHUSIAST"
            />
            <Showcase
              image="/images/hero-car.jpg"
              make="LAMBORGHINI"
              model="The stuff of bedroom posters."
              label="THE DREAM MACHINE"
            />
            <Showcase
              image="/images/ferrari.jpg"
              make="FERRARI"
              model="A discovery worth chasing."
              label="THE HEAD TURNER"
            />
          </div>
          <p className="showcase-note">
            <ShieldCheck size={13} />
            Representative imagery. Rarity is assessed from each real capture,
            never from a poster.
          </p>
        </section>
        <section className="section-block">
          <SectionHeading
            eyebrow="EVERY RIDE HAS ITS RARITY"
            title="From everyday icons to once-in-a-lifetime."
          />
          <RarityGuide />
          <div className="rarity-explainer">
            <span>
              <Zap size={17} />
              RARITY × RARITY = XP
            </span>
            <p>
              Rarity 1 earns 1 XP. Rarity 10 earns 100 XP.
              <br className="sm:hidden" /> Each unique car scores once. Make
              every find count.
            </p>
          </div>
        </section>
        <LeaderboardPreview />
        <section className="last-cta">
          <span className="eyebrow text-lime">YOUR GARAGE IS WAITING</span>
          <h2>
            There’s a legend
            <br />
            around the next corner.
          </h2>
          <Link href="/login" className="btn">
            Let’s go find it
            <ArrowRight size={18} />
          </Link>
          <p>No console. No controller. Just you and the open road.</p>
        </section>
      </div>
    </>
  );
}
function CarIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
    >
      <path d="m3 13 3-7h12l3 7v6H3v-6Zm0 0h18M7 16h2m6 0h2M6 19v2m12-2v2" />
    </svg>
  );
}
function Showcase({
  image,
  make,
  model,
  label,
}: {
  image: string;
  make: string;
  model: string;
  label: string;
}) {
  return (
    <Link href="/login" className="showcase-card">
      <Image
        src={image}
        alt={`${make} — representative automotive photograph`}
        fill
        sizes="(max-width: 640px) 100vw, 33vw"
      />
      <div className="showcase-overlay" />
      <span className="showcase-label">
        <Sparkles size={12} />
        {label}
      </span>
      <div className="showcase-bottom">
        <p className="eyebrow">{make}</p>
        <h3>{model}</h3>
        <span>
          YOUR NEXT DISCOVERY
          <ChevronRight size={14} />
        </span>
      </div>
    </Link>
  );
}
