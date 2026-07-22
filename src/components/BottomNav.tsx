"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "ARCHIVE", icon: "👕" },
  { href: "/erfassen", label: "ADD", icon: "📷" },
  { href: "/vorschlag", label: "LOOKS", icon: "✨" },
] as const;

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-10 border-t border-border bg-card">
      <div className="mx-auto flex max-w-md justify-around px-2 py-2">
        {TABS.map((tab) => {
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className="flex flex-col items-center gap-1"
            >
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-xl text-base ${
                  active ? "bg-foreground text-background" : "bg-background"
                }`}
              >
                {tab.icon}
              </span>
              <span
                className={`font-technical text-[10px] ${
                  active ? "text-foreground" : "text-muted"
                }`}
              >
                {tab.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
