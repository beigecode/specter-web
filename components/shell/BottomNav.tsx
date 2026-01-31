"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { TrendingUp, Gamepad2, BarChart3, BookOpen, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/app", label: "Home", icon: TrendingUp, highlight: false },
  { href: "/game", label: "Game", icon: Gamepad2, highlight: true },
  { href: "/stats", label: "Stats", icon: BarChart3, highlight: false },
  { href: "/guide", label: "Guide", icon: BookOpen, highlight: false },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-paper/95 backdrop-blur-sm border-t border-hairline safe-bottom">
      <div className="max-w-[420px] mx-auto">
        <div className="grid grid-cols-4 h-16">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            const showCTA = item.highlight && !isActive;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-1 transition-colors",
                  isActive ? "text-ink" : "text-muted hover:text-ink/70"
                )}
              >
                {/* "Try now" floating CTA for Game button */}
                {showCTA && (
                  <div className="absolute -top-6 inset-x-0 flex flex-col items-center animate-bounce pointer-events-none">
                    <span className="text-[9px] font-semibold text-ink whitespace-nowrap tracking-wider uppercase">
                      Try now
                    </span>
                    <ChevronDown className="w-3 h-3 text-ink -mt-0.5" />
                  </div>
                )}
                <Icon
                  className={cn(
                    "w-5 h-5 transition-transform",
                    isActive && "scale-110",
                    showCTA && "text-ink"
                  )}
                  strokeWidth={isActive ? 2.5 : showCTA ? 2.5 : 2}
                />
                <span
                  className={cn(
                    "text-[10px] font-medium tracking-wide",
                    isActive && "font-semibold",
                    showCTA && "text-ink font-semibold"
                  )}
                >
                  {item.label}
                </span>
                {/* Active indicator */}
                {isActive && (
                  <div className="absolute bottom-1 w-1 h-1 rounded-full bg-ink" />
                )}
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

