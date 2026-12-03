import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Menu, X } from "lucide-react";
import { NotificationBell } from "@/components/notification-bell";
import { useState } from "react";

const nav = [
  { href: "/app/services", label: "Services" },
  { href: "/app/workers", label: "Helpers" },
  { href: "/app/plans", label: "Plans" },
] as const;

function Logo() {
  return (
    <span className="flex items-center gap-2">
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true" className="text-action">
        <rect x="0.5" y="0.5" width="13" height="13" rx="2" stroke="currentColor" />
        <path d="M2.5 9.5L5.5 6.5L8 8.5L11.5 4.5" stroke="currentColor" strokeWidth="1.2" />
      </svg>
      <span className="text-[15px] font-bold tracking-[-0.04em] text-ink">Meraki</span>
    </span>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, isAdmin, logout, login } = useAuth();
  const [open, setOpen] = useState(false);
  const [location] = useLocation();
  const close = () => setOpen(false);

  return (
    <div className="flex min-h-screen w-full flex-col bg-void text-ink">
      <header className="sticky top-0 z-50 w-full border-b border-border bg-panel">
        <div className="container mx-auto px-4 md:px-6">
          <div className="flex h-14 items-center justify-between gap-3">
            <Link href="/app" className="shrink-0" onClick={close}>
              <Logo />
            </Link>

            <nav className="hidden items-center gap-1 md:flex">
              {nav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-md px-3 py-1.5 text-[13px] transition-colors duration-150 hover:text-ink ${
                    location.startsWith(item.href) ? "text-ink" : "text-muted-foreground"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="flex items-center gap-2">
              {isAuthenticated ? (
                <Link href={isAdmin ? "/admin" : "/app/dashboard"} className="hidden sm:block">
                  <Button variant="ghost" size="sm" className="max-w-[140px] truncate">
                    {isAdmin ? "Dashboard" : user?.name ?? "Account"}
                  </Button>
                </Link>
              ) : (
                <Button variant="ghost" size="sm" className="hidden sm:inline-flex" onClick={login}>
                  Sign in
                </Button>
              )}
              <NotificationBell />
              <Link href="/app/book" onClick={close}>
                <Button size="sm">Book now</Button>
              </Link>
              <button
                type="button"
                className="flex h-9 w-9 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors duration-150 hover:border-white/20 hover:text-ink"
                onClick={() => setOpen(!open)}
                aria-label={open ? "Close menu" : "Open menu"}
                aria-expanded={open}
              >
                {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>

        {open && (
          <div className="border-t border-border bg-panel px-4 py-4">
            <div className="container mx-auto flex flex-col gap-1">
              {nav.map((item) => (
                <Link key={item.href} href={item.href} className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:text-ink" onClick={close}>
                  {item.label}
                </Link>
              ))}
              <div className="my-2 h-px bg-white/[0.08]" />
              {isAuthenticated ? (
                <>
                  <Link href={isAdmin ? "/admin" : "/app/dashboard"} className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:text-ink" onClick={close}>
                    {isAdmin ? "Admin dashboard" : "My dashboard"}
                  </Link>
                  <Link href="/app/bookings" className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:text-ink" onClick={close}>
                    My bookings
                  </Link>
                  <button className="rounded-md px-3 py-2 text-left text-sm text-muted-foreground hover:text-ink" onClick={() => { logout(); close(); }}>
                    Log out
                  </button>
                </>
              ) : (
                <button className="rounded-md px-3 py-2 text-left text-sm text-muted-foreground hover:text-ink" onClick={() => { login(); close(); }}>
                  Sign in
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="w-full flex-1">{children}</main>

      <footer className="border-t border-border bg-panel">
        <div className="container mx-auto flex flex-col gap-3 px-4 py-8 md:flex-row md:items-center md:justify-between md:px-6">
          <Logo />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
            <Link href="/app/services" className="hover:text-ink">Services</Link>
            <Link href="/app/workers" className="hover:text-ink">Helpers</Link>
            <Link href="/app/plans" className="hover:text-ink">Plans</Link>
            <Link href="/app/contact" className="hover:text-ink">Contact</Link>
            <Link href="/app/terms" className="hover:text-ink">Terms</Link>
            <Link href="/app/privacy" className="hover:text-ink">Privacy</Link>
          </div>
          <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
            © {new Date().getFullYear()} Meraki · Addis Ababa
          </p>
        </div>
      </footer>
    </div>
  );
}
