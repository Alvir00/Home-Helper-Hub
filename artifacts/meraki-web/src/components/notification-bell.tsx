import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Bell } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface AppNotification {
  id: number;
  title: string;
  message: string;
  type: string;
  bookingId: number | null;
  actionUrl: string | null;
  createdAt: string;
  isRead?: boolean;
}

/** Bell in the navbar: loads recent notifications then keeps them live over SSE. */
export function NotificationBell() {
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;

    fetch("/api/notifications?limit=20")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        setItems(data.notifications ?? []);
        setUnread(Number(data.unreadCount ?? 0));
      })
      .catch(() => undefined);

    const source = new EventSource("/api/notifications/stream");
    const onNotification = (event: MessageEvent<string>) => {
      try {
        const incoming = JSON.parse(event.data) as AppNotification;
        setItems((prev) => [incoming, ...prev.filter((n) => n.id !== incoming.id)].slice(0, 30));
        setUnread((n) => n + 1);
        toast({ title: incoming.title, description: incoming.message });
      } catch {
        // Ignore malformed events.
      }
    };
    source.addEventListener("notification", onNotification as EventListener);

    return () => {
      cancelled = true;
      source.removeEventListener("notification", onNotification as EventListener);
      source.close();
    };
  }, [isAuthenticated, toast]);

  async function openNotification(item: AppNotification) {
    setOpen(false);
    if (!item.isRead) {
      setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)));
      setUnread((n) => Math.max(0, n - 1));
      await fetch(`/api/notifications/${item.id}/read`, { method: "PATCH" }).catch(() => undefined);
    }
    if (item.actionUrl) setLocation(item.actionUrl);
  }

  if (!isAuthenticated) return null;

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Notifications"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="relative flex h-11 w-11 items-center justify-center rounded-lg border border-border text-foreground transition-colors hover:bg-accent"
      >
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-cta px-1 text-[10px] font-bold text-cta-foreground">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-lg border border-border bg-background shadow-lg">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h3 className="font-semibold">Notifications</h3>
            <button
              type="button"
              className="text-xs font-medium text-primary hover:underline"
              onClick={async () => {
                await fetch("/api/notifications/read-all", { method: "POST" }).catch(() => undefined);
                setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
                setUnread(0);
              }}
            >
              Mark all read
            </button>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {items.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-muted-foreground">You are all caught up.</p>
            ) : (
              items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openNotification(item)}
                  className={cn(
                    "block w-full border-b border-border px-4 py-3 text-left transition-colors hover:bg-accent",
                    !item.isRead && "bg-accent/50",
                  )}
                >
                  <div className="text-sm font-semibold">{item.title}</div>
                  <div className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{item.message}</div>
                  <div className="mt-1 text-[10px] uppercase tracking-wide text-muted-foreground">
                    {new Date(item.createdAt).toLocaleString()}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
