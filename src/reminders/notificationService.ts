import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { getLang, t } from '../i18n';
import { isReminderId, type PlannedNotification } from './reminderService';

/**
 * Adapter around @capacitor/local-notifications. Only active in the native
 * Android app; in the browser all calls are no-ops (speech bubbles still work).
 */
const CHANNEL_ID = 'dino-reminders';
const SMALL_ICON = 'ic_stat_dino';
const ICON_COLOR = '#3FAE5A';

export type NotificationPermission = 'unsupported' | 'granted' | 'denied' | 'prompt';

const isNative = () => Capacitor.isNativePlatform();

let channelReady: Promise<void> | null = null;
/** Language the channel name was created in – re-created (= renamed) after a language switch. */
let channelLang: string | null = null;

function ensureChannel(): Promise<void> {
  if (channelLang !== getLang()) channelReady = null;
  channelLang = getLang();
  channelReady ??= LocalNotifications.createChannel({
    id: CHANNEL_ID,
    name: t('reminders.channel.name'),
    description: t('reminders.channel.description'),
    importance: 3,
  }).catch((error) => {
    channelReady = null;
    throw error;
  });
  return channelReady;
}

async function cancelOurs(): Promise<void> {
  const { notifications } = await LocalNotifications.getPending();
  const ours = notifications.filter((n) => isReminderId(n.id));
  if (ours.length) await LocalNotifications.cancel({ notifications: ours.map((n) => ({ id: n.id })) });
}

export const notificationService = {
  isSupported: isNative,

  async permission(): Promise<NotificationPermission> {
    if (!isNative()) return 'unsupported';
    const { display } = await LocalNotifications.checkPermissions();
    return display === 'granted' ? 'granted' : display === 'denied' ? 'denied' : 'prompt';
  },

  async requestPermission(): Promise<boolean> {
    if (!isNative()) return false;
    const { display } = await LocalNotifications.requestPermissions();
    return display === 'granted';
  },

  /** Replaces all pending reminder notifications with `planned`. */
  async sync(planned: PlannedNotification[]): Promise<void> {
    if (!isNative()) return;
    await ensureChannel();
    await cancelOurs();
    if (!planned.length) return;
    await LocalNotifications.schedule({
      notifications: planned.map((p) => ({
        id: p.id,
        title: p.title,
        body: p.body,
        channelId: CHANNEL_ID,
        smallIcon: SMALL_ICON,
        iconColor: ICON_COLOR,
        extra: { kind: p.kind },
        // Reminders don't need to be exact – avoids the "Alarms & reminders" permission.
        isExactNotification: false,
        schedule: { at: p.at, allowWhileIdle: true },
      })),
    });
  },

  async cancelAll(): Promise<void> {
    if (isNative()) await cancelOurs();
  },

  /** Immediate notification, e.g. "treasure chest found" while the app is in the background. */
  async notifyNow(title: string, body: string): Promise<void> {
    if (!isNative()) return;
    const { display } = await LocalNotifications.checkPermissions();
    if (display !== 'granted') return;
    await ensureChannel();
    await LocalNotifications.schedule({
      notifications: [
        {
          id: 4100,
          title,
          body,
          channelId: CHANNEL_ID,
          smallIcon: SMALL_ICON,
          iconColor: ICON_COLOR,
          isExactNotification: false,
          schedule: { at: new Date(Date.now() + 1_000), allowWhileIdle: true },
        },
      ],
    });
  },

  /** Dev mode: show a sample notification in a few seconds. */
  async sendTest(title: string, body: string): Promise<void> {
    if (!isNative()) return;
    await ensureChannel();
    await LocalNotifications.schedule({
      notifications: [
        {
          id: 3999,
          title,
          body,
          channelId: CHANNEL_ID,
          smallIcon: SMALL_ICON,
          iconColor: ICON_COLOR,
          isExactNotification: false,
          schedule: { at: new Date(Date.now() + 5_000), allowWhileIdle: true },
        },
      ],
    });
  },
};
