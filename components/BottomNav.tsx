"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const items = [
  { label: "Home", icon: "⌂", href: "/" },
  { label: "Shorts", icon: "ϟ", href: "/shorts" },
  { label: "Create", icon: "+", href: "/upload" },
  { label: "Library", icon: "▤", href: "/library" },
  { label: "Profile", icon: "◉", href: "/settings" },
];

export default function BottomNav() {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setCollapsed(true), 5000);
    return () => window.clearTimeout(timer);
  }, []);

  function handleIconClick(e: React.MouseEvent) {
    if (collapsed) {
      e.preventDefault();
      setCollapsed(false);
    }
  }

  return (
    <nav
      className={`portal-nav ${collapsed ? "nw-nav-collapsed" : ""}`}
      aria-label="Main navigation"
    >
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="portal-item"
          onClick={handleIconClick}
          aria-label={item.label}
          title={item.label}
        >
          <span className="portal-item-icon">{item.icon}</span>
        </Link>
      ))}
    </nav>
  );
}
