// Shared PWA install state. Imported from main.tsx so the
// `beforeinstallprompt` event is caught even when it fires before React mounts.

export type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

type Listener = () => void;

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<Listener>();

function emit() {
  listeners.forEach((fn) => fn());
}

/** Only touch browser globals when they exist (safe for any non-browser render). */
function hasWindow() {
  return typeof window !== 'undefined';
}

/** True when the shop is already running as the installed app (PWA or the Android APK WebView). */
export function isNativeApp(): boolean {
  if (!hasWindow()) return false;
  if (isStandaloneMode()) return true;
  const cap = (window as Window & { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  try {
    if (cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform()) return true;
  } catch {
    // ignore
  }
  const ua = navigator.userAgent || '';
  return /\bwv\b/.test(ua) || /Capacitor/i.test(ua);
}

export function isStandaloneMode(): boolean {
  if (!hasWindow()) return false;
  try {
    if (window.matchMedia('(display-mode: standalone)').matches) return true;
  } catch {
    // ignore
  }
  return (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/iPad|iPhone|iPod/.test(ua)) return true;
  // iPadOS 13+ reports as MacIntel; touch points reveal it is an iPad.
  return navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1;
}

export function getInstallState() {
  return {
    promptReady: deferredPrompt !== null,
    installed: installed || isStandaloneMode(),
    ios: isIOSDevice(),
  };
}

export function subscribeInstall(fn: Listener) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export async function promptInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  const event = deferredPrompt;
  if (!event) return 'unavailable';
  await event.prompt();
  const choice = await event.userChoice;
  deferredPrompt = null;
  if (choice.outcome === 'accepted') installed = true;
  emit();
  return choice.outcome;
}

if (hasWindow()) {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    emit();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installed = true;
    emit();
  });
  try {
    window.matchMedia('(display-mode: standalone)').addEventListener('change', emit);
  } catch {
    // older browsers: no change listener
  }
}
