import type { IconType } from "react-icons";
import { BiLink } from "react-icons/bi";
import { FaUserPlus } from "react-icons/fa6";
import { FiPlus } from "react-icons/fi";
import { LuHighlighter } from "react-icons/lu";
import { MdNotificationsActive, MdOutlineAlternateEmail } from "react-icons/md";

/**
 * The badge on the avatar per notification type, mirroring the web app's
 * `features/notifications/lib/utils/icon.tsx` and `NotificationItem`. Without
 * a color it takes the primary one; types not listed get no badge.
 */
export const ACTIVITY_ICONS: Partial<
  Record<string, { icon: IconType; color?: string }>
> = {
  USER_ADDED_YOUR_CARD: { icon: FiPlus },
  USER_ADDED_YOUR_BSKY_POST: { icon: FiPlus },
  USER_ADDED_YOUR_COLLECTION: { icon: FiPlus },
  USER_ADDED_TO_YOUR_COLLECTION: { icon: FiPlus },
  SUBSCRIBED_USER_ADDED_CARD: { icon: MdNotificationsActive },
  USER_ADDED_CARD_TO_SUBSCRIBED_COLLECTION: { icon: MdNotificationsActive },
  USER_ADDED_SUBSCRIBED_COLLECTION: { icon: MdNotificationsActive },
  SUBSCRIBED_USER_MADE_CONNECTION: {
    icon: MdNotificationsActive,
    color: "green",
  },
  USER_CONNECTED_SUBSCRIBED_COLLECTION: {
    icon: MdNotificationsActive,
    color: "green",
  },
  USER_CONNECTED_YOUR_URL: { icon: BiLink, color: "green" },
  USER_CONNECTED_YOUR_POST: { icon: BiLink, color: "green" },
  USER_CONNECTED_YOUR_COLLECTION: { icon: BiLink, color: "green" },
  USER_CONNECTED_YOUR_ANNOTATION: { icon: BiLink, color: "green" },
  USER_FOLLOWED_YOU: { icon: FaUserPlus, color: "gray" },
  USER_FOLLOWED_YOUR_COLLECTION: { icon: FaUserPlus, color: "gray" },
  USER_ANNOTATED_YOUR_URL: { icon: LuHighlighter, color: "lime" },
  SUBSCRIBED_USER_ANNOTATED_URL: { icon: LuHighlighter, color: "lime" },
  USER_MENTIONED_YOU: { icon: MdOutlineAlternateEmail, color: "blue" },
};
