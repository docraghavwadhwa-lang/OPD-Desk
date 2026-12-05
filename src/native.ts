import { App as CapApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { StatusBar, Style } from '@capacitor/status-bar';
import { supabase } from './utils/supabase';
import { isNative, NATIVE_AUTH_CALLBACK } from './utils/platform';

/** Native-only setup: status bar + finishing Google sign-in from the deep link. */
export const initNative = () => {
  if (!isNative()) return;

  StatusBar.setStyle({ style: Style.Light }).catch(() => undefined);
  StatusBar.setBackgroundColor({ color: '#ffffff' }).catch(() => undefined);

  CapApp.addListener('appUrlOpen', async ({ url }) => {
    if (!url.startsWith(NATIVE_AUTH_CALLBACK) || !supabase) return;
    const code = new URL(url.replace('com.opddesk.app://', 'https://x/')).searchParams.get('code');
    if (code) {
      await supabase.auth.exchangeCodeForSession(code);
    }
    Browser.close().catch(() => undefined);
  });
};

/** Google sign-in: web redirects in place, the native app opens the system browser. */
export const signInWithGoogle = async () => {
  if (!supabase) throw new Error('Cloud sign-in is not configured yet.');
  if (isNative()) {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: NATIVE_AUTH_CALLBACK, skipBrowserRedirect: true },
    });
    if (error) throw error;
    if (data?.url) await Browser.open({ url: data.url, presentationStyle: 'popover' });
    return;
  }
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${window.location.origin}/` },
  });
  if (error) throw error;
};
