// Contract of the notices inside the site (spec 022).
import type { NotificationKind } from "@prisma/client";

export type { NotificationKind };

export interface Notice {
  id: number;
  kind: NotificationKind;
  /** Order number or product name; the interface writes the sentence in the person's language. */
  subject: string;
  link: string;
  createdAt: string;
  read: boolean;
}

export interface NotificationSettings {
  orders: boolean;
  favorites: boolean;
}

export interface NotificationsResponse {
  notifications: Notice[];
  unread: number;
  settings: NotificationSettings;
}
