import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import SideMenu from "@/components/SideMenu";

export const metadata: Metadata = {
  title: "NEW WORLD — Watch • Create • Share",
  description: "Your world. Your videos. Your community.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <Header />
          <SideMenu />
          {children}
          <BottomNav />
        </AuthProvider>
      </body>
    </html>
  );
}
