"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

const links = [
  { label: "History", icon: "◷", href: "/history" },
  { label: "Wallet", icon: "◈", href: "/wallet" },
  { label: "Subscriptions", icon: "▣", href: "/subscriptions" },
  { label: "Settings", icon: "⚙", href: "/settings" },
];

export default function SideMenu() {
  const [active, setActive] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const router = useRouter();

  const stopTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  const startTimer = (href: string, label: string) => {
    stopTimer();
    setActive(label);
    timer.current = setTimeout(() => {
      router.push(href);
      setActive(null);
    }, 500);
  };

  return (
    <aside className="glass-sidebar">
      <Link
        href="/"
        className="glass-nw-logo"
        aria-label="NEW WORLD Home"
      >
        NW
      </Link>

      <nav className="glass-sidebar-items">
        {links.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`glass-sidebar-item ${
              active === item.label ? "glass-item-active" : ""
            }`}
            onPointerEnter={() => startTimer(item.href, item.label)}
            onPointerLeave={() => {
              stopTimer();
              setActive(null);
            }}
            onTouchStart={() => startTimer(item.href, item.label)}
            onTouchEnd={stopTimer}
            onTouchCancel={() => {
              stopTimer();
              setActive(null);
            }}
            onClick={(event) => {
              if (active !== item.label) {
                event.preventDefault();
                startTimer(item.href, item.label);
              }
            }}
            aria-label={item.label}
          >
            <span className="glass-sidebar-icon">{item.icon}</span>
            <span className="glass-sidebar-label">{item.label}</span>
          </Link>
        ))}
      </nav>
    </aside>
  );
}
