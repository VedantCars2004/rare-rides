"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  CarFront,
  Home,
  LogOut,
  ScanLine,
  Trophy,
  UserRound,
  Zap,
} from "lucide-react";
import { useUser } from "./AuthProvider";
import { useGarage } from "./GameProvider";
import { initials, progression } from "@/lib/game";
const links = [
  { href: "/", label: "Home", icon: Home },
  { href: "/garage", label: "Garage", icon: CarFront },
  { href: "/hunt", label: "Hunt", icon: ScanLine },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
  { href: "/profile", label: "Profile", icon: UserRound },
];
export default function Navbar() {
  const { user, loading, logout } = useUser();
  const { data } = useGarage();
  const path = usePathname();
  return (
    <>
      <header className="site-header">
        <nav className="shell desktop-nav" aria-label="Main navigation">
          <Link href="/" className="brand" aria-label="Rare Rides home">
            <span className="brand-mark">
              <Zap size={23} fill="currentColor" />
            </span>
            <span>
              RARE<span className="brand-light">RIDES</span>
              <small>THE REAL WORLD. COLLECTED.</small>
            </span>
          </Link>
          <div className="desktop-links">
            <Link href="/hunt" className={path === "/hunt" ? "active" : ""}>
              <ScanLine size={15} />
              Hunt
            </Link>
            <Link href="/garage" className={path === "/garage" ? "active" : ""}>
              My Garage
            </Link>
            <Link
              href="/leaderboard"
              className={path === "/leaderboard" ? "active" : ""}
            >
              Leaderboard
            </Link>
          </div>
          <div className="nav-account">
            {loading ? (
              <span className="skeleton nav-skeleton" />
            ) : user ? (
              <>
                <Link href="/profile" className="nav-player">
                  <span className="avatar avatar-small">
                    {initials(data?.displayName || "Driver")}
                  </span>
                  <span>
                    {data?.displayName || "Create driver tag"}
                    <small>LEVEL {progression(data?.points || 0).level}</small>
                  </span>
                </Link>
                <button
                  className="icon-button signout-nav"
                  aria-label="Sign out"
                  onClick={() => void logout()}
                >
                  <LogOut size={17} />
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="signin-link">
                  Sign in
                </Link>
                <Link href="/login" className="btn btn-small">
                  Join the hunt
                  <ArrowUpRight size={16} />
                </Link>
              </>
            )}
          </div>
        </nav>
      </header>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {links.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={path === href ? "page" : undefined}
            className={`${path === href ? "active " : ""}${href === "/hunt" ? "hunt-nav" : ""}`}
          >
            <span>
              <Icon size={href === "/hunt" ? 25 : 21} />
            </span>
            <small>{label}</small>
          </Link>
        ))}
      </nav>
    </>
  );
}
