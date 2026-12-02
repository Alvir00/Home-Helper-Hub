import { Router } from "express";
import { db } from "@workspace/db";
import { notificationsTable } from "@workspace/db";
import { and, desc, eq, sql } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import { parsePagination } from "../lib/pagination";
import { notificationEvents, type NotificationPayload } from "../lib/notifications";

const router = Router();

function serialize(row: typeof notificationsTable.$inferSelect): NotificationPayload {
  return {
    id: row.id,
    userId: row.userId,
    title: row.title,
    message: row.message,
    type: row.type,
    bookingId: row.bookingId,
    actionUrl: row.actionUrl,
    createdAt: row.createdAt.toISOString(),
  };
}

/** All routes are scoped to the signed-in user — no cross-account reads. */
router.get("/notifications", requireAuth, async (req, res) => {
  const { limit, offset } = parsePagination(req.query as Record<string, unknown>);
  const rows = await db
    .select()
    .from(notificationsTable)
    .where(eq(notificationsTable.userId, req.userId!))
    .orderBy(desc(notificationsTable.createdAt))
    .limit(limit)
    .offset(offset);

  const [count] = await db
    .select({ total: sql<number>`count(*)`, unread: sql<number>`count(*) filter (where not is_read)` })
    .from(notificationsTable)
    .where(eq(notificationsTable.userId, req.userId!));

  return res.json({
    notifications: rows.map(serialize),
    total: Number(count?.total ?? 0),
    unreadCount: Number(count?.unread ?? 0),
  });
});

router.patch("/notifications/:id/read", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: "bad_request", message: "Invalid id" });
  }
  const [row] = await db
    .update(notificationsTable)
    .set({ isRead: true })
    .where(and(eq(notificationsTable.id, id), eq(notificationsTable.userId, req.userId!)))
    .returning();
  if (!row) return res.status(404).json({ error: "not_found", message: "Notification not found" });
  return res.json(serialize(row));
});

router.post("/notifications/read-all", requireAuth, async (req, res) => {
  await db
    .update(notificationsTable)
    .set({ isRead: true })
    .where(eq(notificationsTable.userId, req.userId!));
  return res.json({ ok: true });
});

/**
 * Server-sent events: the notification bell keeps one of these open and gets
 * new rows pushed immediately. Connections are cleaned up on disconnect.
 */
router.get("/notifications/stream", requireAuth, async (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const userId = req.userId!;
  const eventName = `user:${userId}`;
  const send = (payload: NotificationPayload) => {
    res.write(`event: notification\ndata: ${JSON.stringify(payload)}\n\n`);
  };

  notificationEvents.on(eventName, send);
  res.write(": connected\n\n");

  const keepAlive = setInterval(() => res.write(": ping\n\n"), 25_000);
  req.on("close", () => {
    clearInterval(keepAlive);
    notificationEvents.off(eventName, send);
  });
});

export default router;
