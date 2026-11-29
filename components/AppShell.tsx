"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import SideMenu from "@/components/SideMenu";

const publicPages = [
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/privacy-policy",
  "/about",
  "/contact",
  "/terms",
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const isPublicPage = publicPages.includes(pathname);
  const isAuthEntryPage = pathname === "/login" || pathname === "/signup";

  useEffect(() => {
    if (loading) return;

    if (!user && !isPublicPage) {
      router.replace("/login");
    } else if (user && isAuthEntryPage) {
      router.replace("/");
    }
  }, [user, loading, isPublicPage, isAuthEntryPage, router]);

  if (loading) {
    return <main className="page"><div className="empty">Loading NEW WORLD...</div></main>;
  }

  if (!user && !isPublicPage) {
    return <main className="page"><div className="empty">Please log in...</div></main>;
  }

  if (isPublicPage) {
    return <>{children}</>;
  }

  return (
    <>
      <Header />
      <SideMenu />
      {children}
      <BottomNav />
    </>
  );
}
