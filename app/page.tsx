"use client";
import { useUser } from "@/components/AuthProvider";
import Landing from "@/components/Landing";
import Dashboard from "@/components/Dashboard";
export default function Home() {
  const { user } = useUser();
  return user ? <Dashboard /> : <Landing />;
}
