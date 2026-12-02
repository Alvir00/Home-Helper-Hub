import { EventEmitter } from "node:events";
import { db } from "@workspace/db";
import { notificationsTable } from "@workspace/db";
import type { NotificationTypeValue } from "./notificationTypes";

/**
 * In-process fan-out for the in-app notification bell. Each server-sent-events
 * listener registers for its own user id; a multi-instance deployment should
 * swap this emitter for Redis pub/sub or the host's realtime service.
 */
export const notificationEvents = new EventEmitter();
notificationEvents.setMaxListeners(0);

export interface NotificationPayload {
  id: number;
  userId: number;
  title: string;
  message: string;
  type: NotificationTypeValue;
  bookingId: number | null;
  actionUrl: string | null;
  createdAt: string;
}

export async function notifyUser(input: {
  userId: number;
  title: string;
  message: string;
  type?: NotificationTypeValue;
  bookingId?: number;
  actionUrl?: string;
}): Promise<NotificationPayload | null> {
  try {
    const [row] = await db
      .insert(notificationsTable)
      .values({
        userId: input.userId,
        title: input.title,
        message: input.message,
        type: input.type ?? "system",
        bookingId: input.bookingId ?? null,
        actionUrl: input.actionUrl ?? null,
      })
      .returning();

    const payload: NotificationPayload = {
      id: row.id,
      userId: row.userId,
      title: row.title,
      message: row.message,
      type: row.type,
      bookingId: row.bookingId,
      actionUrl: row.actionUrl,
      createdAt: row.createdAt.toISOString(),
    };
    notificationEvents.emit(`user:${row.userId}`, payload);
    return payload;
  } catch (err) {
    // Notifications are best-effort: never fail a booking over a bell update.
    console.error("Failed to create notification", err);
    return null;
  }
}
