import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Sparkles, Menu, X, HelpCircle } from "lucide-react";
import { NotificationBell } from "@/components/notification-bell";
import { useState } from "react";

const nav = [
  { href: "/app/services", label: "Services" },
  { href: "/app/workers", label: "Helpers" },
  { href: "/app/plans", label: "Plans & deals" },
] as const;

function CookieNotice() {
  const [accepted, setAccepted] = useState(() => {
    try {
      return localStorage.getItem("meraki-cookie-notice") === "accepted";
    } catch {
      return false;
    }
  });

  if (accepted) return null;

  const accept = () => {
    try {
      localStorage.setItem("meraki-cookie-notice", "accepted");
    } catch {
      // Storage can be disabled; the notice simply returns next visit.
    }
    setAccepted(true);
  };

  return (
    <div className="dark-section fixed inset-x-0 bottom-0 z-[60] border-t border-white/10">
      <div className="container mx-auto px-4 md:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-white">A quick note about cookies</p>
          <p className="mt-0.5 text-xs text-white/70">
            We use only what is needed to keep you signed in and remember your choices.{" "}
            <Link href="/app/privacy" className="font-medium text-[#BFEBD4] underline underline-offset-2 hover:text-white">
              Read more →
            </Link>
          </p>
        </div>
        <Button size="sm" onClick={accept} className="shrink-0">Accept</Button>
      </div>
    </div>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, isAdmin, logout, login } = useAuth();
  const [open, setOpen] = useState(false);
  const [location] = useLocation();
  const close = () => setOpen(false);
  // The landing page stays focused on services and booking: no helper promo.
  const isLanding = location === "/" || location === "/app";

  return (
    <div className="flex min-h-screen w-full flex-col bg-background text-foreground">
      {/* White header: wordmark, links, green pill and square menu */}
      <header className="sticky top-0 z-50 w-full border-b border-border bg-background">
        <div className="container mx-auto px-4 md:px-6">
          <div className="flex h-16 items-center justify-between gap-3">
            <Link href="/app" className="flex shrink-0 items-center gap-2" onClick={close}>
              <Sparkles className="h-6 w-6 text-cta" />
              <span className="text-xl font-semibold tracking-[-0.04em] text-foreground">meraki</span>
            </Link>

            <nav className="hidden items-center gap-1 md:flex">
              {nav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-primary ${
                    location.startsWith(item.href) ? "bg-accent text-primary" : "text-foreground/80"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
              {isAuthenticated && (
                <Link
                  href={isAdmin ? "/admin" : "/app/dashboard"}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-primary ${
                    location.startsWith(isAdmin ? "/admin" : "/app/dashboard") ? "bg-accent text-primary" : "text-foreground/80"
                  }`}
                >
                  {isAdmin ? "Admin" : "Dashboard"}
                </Link>
              )}
            </nav>

            <div className="flex items-center gap-2">
              {isAuthenticated ? (
                <Button variant="ghost" size="sm" className="hidden max-w-[140px] truncate lg:inline-flex" onClick={logout}>
                  {user?.name} · Log out
                </Button>
              ) : (
                <Button variant="ghost" size="sm" className="hidden sm:inline-flex" onClick={login}>
                  Sign in
                </Button>
              )}
              <NotificationBell />
              <Link href="/app/book" className="hidden sm:block" onClick={close}>
                <Button size="sm">Book now</Button>
              </Link>
              <button
                type="button"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border text-foreground transition-colors hover:bg-accent"
                onClick={() => setOpen(!open)}
                aria-label={open ? "Close menu" : "Open menu"}
                aria-expanded={open}
              >
                {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        {open && (
          <div className="border-t border-border bg-background px-4 py-4 shadow-lg">
            <div className="container mx-auto flex flex-col gap-1">
              {nav.map((item) => (
                <Link key={item.href} href={item.href} className="rounded-lg px-3 py-2.5 text-sm font-medium text-foreground/80 hover:bg-accent hover:text-primary" onClick={close}>
                  {item.label}
                </Link>
              ))}
              <div className="my-2 h-px bg-border" />
              {isAuthenticated ? (
                <>
                  <Link href={isAdmin ? "/admin" : "/app/dashboard"} className="rounded-lg px-3 py-2.5 text-sm font-medium text-foreground/80 hover:bg-accent hover:text-primary" onClick={close}>
                    {isAdmin ? "Admin dashboard" : "My dashboard"}
                  </Link>
                  <Link href="/app/bookings" className="rounded-lg px-3 py-2.5 text-sm font-medium text-foreground/80 hover:bg-accent hover:text-primary" onClick={close}>
                    My bookings
                  </Link>
                  <button className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-foreground/80 hover:bg-accent hover:text-primary" onClick={() => { logout(); close(); }}>
                    Log out
                  </button>
                </>
              ) : (
                <>
                  <button className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-foreground/80 hover:bg-accent hover:text-primary" onClick={() => { login(); close(); }}>
                    Sign in
                  </button>
                  <Link href="/app/register" className="rounded-lg px-3 py-2.5 text-sm font-medium text-foreground/80 hover:bg-accent hover:text-primary" onClick={close}>
                    Create an account
                  </Link>
                </>
              )}
              <Link href="/app/book" className="mt-2 sm:hidden" onClick={close}>
                <Button className="w-full">Book now</Button>
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Mint announcement strip — hidden on the clean landing page */}
      {!isLanding && (
        <div className="announcement">
          <div className="container mx-auto px-4 md:px-6 py-2.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-sm">
            <span className="new-badge">New</span>
            <span>Helpers can now apply online — join the Meraki team.</span>
            <Link href="/app/become-a-helper" className="font-medium text-primary underline underline-offset-2 hover:text-primary/80">
              Read more →
            </Link>
          </div>
        </div>
      )}

      <main className="flex-1 w-full">{children}</main>

      {/* Dark forest footer */}
      <footer className="dark-section">
        <div className="container mx-auto px-4 md:px-6 py-14">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="col-span-2 md:col-span-1">
              <Link href="/app" className="flex items-center gap-2 mb-3">
                <Sparkles className="h-5 w-5 text-cta" />
                <span className="text-lg font-semibold tracking-[-0.04em] text-white">meraki</span>
              </Link>
              <p className="text-sm leading-relaxed text-white/70">
                Trusted home cleaning & laundry help across Addis Ababa. Book by the hour, pay after the job.
              </p>
            </div>
            <div>
              <h3 className="mb-3 text-xs font-mono font-semibold uppercase tracking-[0.18em] text-[#BFEBD4]">Services</h3>
              <ul className="space-y-2 text-sm text-white/70">
                <li><Link href="/app/services" className="hover:text-white hover:underline">House cleaning</Link></li>
                <li><Link href="/app/services" className="hover:text-white hover:underline">Kitchen deep clean</Link></li>
                <li><Link href="/app/services" className="hover:text-white hover:underline">Laundry & ironing</Link></li>
                <li><Link href="/app/plans" className="hover:text-white hover:underline">Subscription plans</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="mb-3 text-xs font-mono font-semibold uppercase tracking-[0.18em] text-[#BFEBD4]">Company</h3>
              <ul className="space-y-2 text-sm text-white/70">
                {!isLanding && (
                  <>
                    <li><Link href="/app/workers" className="hover:text-white hover:underline">Our helpers</Link></li>
                    <li><Link href="/app/become-a-helper" className="hover:text-white hover:underline">Become a helper</Link></li>
                  </>
                )}
                <li><Link href="/app/book" className="hover:text-white hover:underline">Book a service</Link></li>
                <li><Link href="/app/contact" className="hover:text-white hover:underline">Contact us</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="mb-3 text-xs font-mono font-semibold uppercase tracking-[0.18em] text-[#BFEBD4]">Support</h3>
              <ul className="space-y-2 text-sm text-white/70">
                <li><Link href="/app/bookings" className="hover:text-white hover:underline">My bookings</Link></li>
                <li><Link href="/app/profile" className="hover:text-white hover:underline">Account</Link></li>
                <li className="inline-flex items-center gap-1.5"><HelpCircle className="h-4 w-4" /> help@meraki.et</li>
              </ul>
            </div>
          </div>
          <div className="mt-12 border-t border-white/15 pt-6 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-white/60">
            <p>© {new Date().getFullYear()} Meraki. All rights reserved.</p>
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
              <Link href="/app/terms" className="hover:text-white hover:underline">Terms</Link>
              <Link href="/app/privacy" className="hover:text-white hover:underline">Privacy</Link>
              <Link href="/app/contact" className="hover:text-white hover:underline">Contact</Link>
              <span>Addis Ababa, Ethiopia · Prices in ETB</span>
            </div>
          </div>
        </div>
      </footer>

      <CookieNotice />
    </div>
  );
}
