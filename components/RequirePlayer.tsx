"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "./AuthProvider";
import { ScanLine } from "lucide-react";
export default function RequirePlayer({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useUser();
  const router = useRouter();
  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [user, loading, router]);
  if (loading || !user)
    return (
      <div className="auth-loading" role="status">
        <ScanLine size={30} />
        <p>Getting your driver pass ready…</p>
      </div>
    );
  return <>{children}</>;
}
