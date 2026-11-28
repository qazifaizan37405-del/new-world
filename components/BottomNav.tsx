"use client";

import Link from "next/link";

const items = [
  { label: "Home", icon: "⌂", href: "/" },
  { label: "Shorts", icon: "ϟ", href: "/shorts" },
  { label: "Create", icon: "+", href: "/upload" },
  { label: "Library", icon: "▤", href: "/library" },
  { label: "Profile", icon: "◉", href: "/settings" },
];

export default function BottomNav() {
  return (
    <nav className="portal-nav" aria-label="Main navigation">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="portal-item"
          aria-label={item.label}
          title={item.label}
        >
          <span className="portal-item-icon">{item.icon}</span>
        </Link>
      ))}
    </nav>
  );
}
