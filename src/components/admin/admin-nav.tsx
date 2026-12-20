"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { adminNav } from "@config/admin";
import { cn } from "@/lib/utils";

// The admin panel's menu (sections from config/admin.ts). Rendered by src/app/admin/layout.tsx
// inside <Suspense>, only for admins.

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Admin"
      className="border-b border-border bg-surface/80 backdrop-blur anchored-[admin-nav]"
    >
      <ul className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 py-2 text-sm sm:px-6">
        <li className="mr-2 flex items-center font-heading font-bold">Admin</li>
        {adminNav.map((item) => {
          const active =
            item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
          return (
            <li key={item.id}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center rounded-lg px-3 py-1.5 whitespace-nowrap text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground touch:min-h-11",
                  active && "bg-white/10 text-foreground",
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
