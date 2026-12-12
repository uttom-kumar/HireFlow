const SOUND_ENABLED_KEY = "hireflow_notification_sound";
const LAST_SOUND_LOCK_KEY = "hireflow_last_notification_sound_lock";
export const NOTIFICATION_SOUND_SYNC_EVENT = "hireflow:notification-sound-change";

const SOUND_COOLDOWN_MS = 1200;
const MAX_PLAYED_IDS = 50;

let sharedAudioContext: AudioContext | null = null;
const playedNotificationIds: string[] = [];

type AudioContextConstructor = typeof AudioContext;

function getAudioContextConstructor(): AudioContextConstructor | null {
  if (typeof window === "undefined") return null;
  const win = window as Window & {
    webkitAudioContext?: AudioContextConstructor;
  };
  return window.AudioContext ?? win.webkitAudioContext ?? null;
}

function getOrCreateAudioContext(): AudioContext | null {
  const Ctor = getAudioContextConstructor();
  if (!Ctor) return null;

  if (!sharedAudioContext || sharedAudioContext.state === "closed") {
    sharedAudioContext = new Ctor();
  }
  return sharedAudioContext;
}

export function isNotificationSoundEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(SOUND_ENABLED_KEY) !== "false";
  } catch {
    return true;
  }
}

export function setNotificationSoundEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SOUND_ENABLED_KEY, enabled ? "true" : "false");
  } catch {
    // Ignore storage quota / privacy mode errors
  }
  window.dispatchEvent(new CustomEvent(NOTIFICATION_SOUND_SYNC_EVENT));
}

export function setupNotificationAudioUnlock(): () => void {
  if (typeof window === "undefined") return () => {};

  const unlock = () => {
    try {
      const ctx = getOrCreateAudioContext();
      if (ctx && ctx.state === "suspended") {
        void ctx.resume().catch(() => undefined);
      }
    } catch {
      // Autoplay unlock failures must remain silent
    }
  };

  window.addEventListener("pointerdown", unlock, { passive: true });
  window.addEventListener("keydown", unlock, { passive: true });

  return () => {
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
  };
}

function shouldSkipDueToDedup(notificationId?: string): boolean {
  if (notificationId && playedNotificationIds.includes(notificationId)) {
    return true;
  }

  const now = Date.now();
  try {
    const rawLock = window.localStorage.getItem(LAST_SOUND_LOCK_KEY);
    if (rawLock) {
      const parsed = JSON.parse(rawLock) as { id?: string; at?: number };
      if (notificationId && parsed.id === notificationId) {
        return true;
      }
      if (typeof parsed.at === "number" && now - parsed.at < SOUND_COOLDOWN_MS) {
        return true;
      }
    }
    window.localStorage.setItem(
      LAST_SOUND_LOCK_KEY,
      JSON.stringify({ id: notificationId ?? "", at: now })
    );
  } catch {
    // Proceed cleanly if localStorage is restricted
  }

  if (notificationId) {
    playedNotificationIds.push(notificationId);
    if (playedNotificationIds.length > MAX_PLAYED_IDS) {
      playedNotificationIds.shift();
    }
  }

  return false;
}

function scheduleTone(
  ctx: AudioContext,
  frequency: number,
  startOffsetSec: number,
  durationSec: number,
  peakGain: number
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  const startTime = ctx.currentTime + startOffsetSec;
  const endTime = startTime + durationSec;

  osc.type = "sine";
  osc.frequency.setValueAtTime(frequency, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, endTime);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(endTime + 0.02);
}

export async function playNotificationSound(
  notificationId?: string,
  options?: { force?: boolean }
): Promise<boolean> {
  if (typeof window === "undefined") return false;

  const force = Boolean(options?.force);
  if (!force && !isNotificationSoundEnabled()) {
    return false;
  }

  if (!force && shouldSkipDueToDedup(notificationId)) {
    return false;
  }

  try {
    const ctx = getOrCreateAudioContext();
    if (!ctx) return false;

    if (ctx.state === "suspended") {
      await ctx.resume();
    }
    if (ctx.state !== "running") {
      return false;
    }

    // Two-tone chime (D5 -> A5)
    scheduleTone(ctx, 587.33, 0, 0.16, 0.12);
    scheduleTone(ctx, 880, 0.11, 0.24, 0.14);
    return true;
  } catch {
    return false;
  }
}
