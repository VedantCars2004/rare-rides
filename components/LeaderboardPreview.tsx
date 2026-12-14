import Link from "next/link";
import { ArrowUpRight, Trophy, UserPlus, Users } from "lucide-react";
export default function LeaderboardPreview() {
  return (
    <section className="leaderboard-teaser panel">
      <div className="teaser-copy">
        <span className="eyebrow text-lime">
          <Trophy size={15} />A LITTLE FRIENDLY COMPETITION
        </span>
        <h2>
          Your friends.
          <br />
          Your bragging rights.
        </h2>
        <p className="muted">
          Build your own leaderboard. Add your friends by Driver Tag and see
          who’s making the best discoveries.
        </p>
        <Link href="/leaderboard" className="text-link">
          Build your starting grid
          <ArrowUpRight size={17} />
        </Link>
      </div>
      <div className="teaser-ranks">
        <div className="teaser-empty">
          <Users size={32} />
          <h3>A leaderboard with your people.</h3>
          <p>
            Only you and the drivers you choose to add. Every unique ride brings
            a little more friendly rivalry.
          </p>
          <Link href="/login" className="text-link">
            <UserPlus size={16} />
            Join the hunt
          </Link>
        </div>
      </div>
    </section>
  );
}
