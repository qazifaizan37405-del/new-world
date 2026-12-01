"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const links = [
  { label: "Home", icon: "⌂", href: "/" },
  { label: "Shorts", icon: "ϟ", href: "/shorts" },
  { label: "Subscriptions", icon: "▣", href: "/subscriptions" },
  { label: "History", icon: "◷", href: "/history" },
  { label: "Wallet", icon: "◈", href: "/wallet" },
  { label: "Notifications", icon: "♧", href: "/notifications" },
  { label: "Settings", icon: "⚙", href: "/settings" },
  { label: "Premium", icon: "✦", href: "/premium" },
];

export default function SideMenu() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setCollapsed(true), 5000);
    return () => window.clearTimeout(timer);
  }, []);

  function handleIconClick(e: React.MouseEvent, href: string) {
    if (collapsed) {
      e.preventDefault();
      setCollapsed(false);
    }
  }

  return (
    <aside className={`glass-sidebar ${collapsed ? "glass-sidebar-icons-only" : ""}`}>
      <Link
        href="/"
        className="glass-nw-logo"
        onClick={(e) => handleIconClick(e, "/")}
      >
        NW
      </Link>

      <nav className="glass-sidebar-items" aria-label="Sidebar navigation">
        {links.map((item) => {
          const active = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={(e) => handleIconClick(e, item.href)}
              className={`glass-sidebar-item ${active ? "glass-item-active" : ""}`}
              aria-label={item.label}
              title={item.label}
            >
              <span className="glass-sidebar-icon">{item.icon}</span>
              <span className="glass-sidebar-label">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
