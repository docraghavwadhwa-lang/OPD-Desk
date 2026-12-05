import { Capacitor } from '@capacitor/core';

export const isNative = () => Capacitor.isNativePlatform();
export const getPlatform = (): 'web' | 'android' | 'ios' => Capacitor.getPlatform() as 'web' | 'android' | 'ios';

/** Deep-link scheme used by the native app to come back from Google sign-in */
export const NATIVE_AUTH_CALLBACK = 'com.opddesk.app://auth-callback';

export const todayISO = () => {
  const d = new Date();
  const tz = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tz).toISOString().split('T')[0];
};

export const formatLongDate = (d = new Date()) =>
  d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
