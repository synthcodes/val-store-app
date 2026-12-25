import { useEffect, useRef } from 'react';
import { WebView } from 'react-native-webview';
import { AUTH_URL, LOGOUT_URL, tokensFromUrl, type Tokens } from './riot';

type Props = {
  mode: 'restore' | 'signIn' | 'signOut';
  onTokens: (tokens: Tokens) => void;
  onNeedsSignIn: () => void;
  onSignedOut: () => void;
  onFail: (message: string) => void;
};

/**
 * Riot's own sign-in page. Its session cookie stays in the web view's storage, so
 * this app never sees the password and never saves a token.
 */
export function RiotWebView({ mode, onTokens, onNeedsSignIn, onSignedOut, onFail }: Props) {
  const done = useRef(false);
  const finish = (action: () => void) => {
    if (done.current) return;
    done.current = true;
    action();
  };

  useEffect(() => {
    if (mode === 'signIn') return;
    const timer = setTimeout(
      () =>
        finish(() =>
          onFail("Riot's sign-in page took too long to answer. Check your connection, then try again."),
        ),
      20000,
    );
    return () => clearTimeout(timer);
  }, [mode]);

  const check = (url: string) => {
    const tokens = mode === 'signOut' ? null : tokensFromUrl(url);
    if (tokens) {
      finish(() => onTokens(tokens));
      return false;
    }
    if (mode === 'restore' && url.startsWith('https://authenticate.riotgames.com/')) {
      finish(onNeedsSignIn);
      return false;
    }
    return true;
  };

  return (
    <WebView
      source={{ uri: mode === 'signOut' ? LOGOUT_URL : AUTH_URL }}
      onShouldStartLoadWithRequest={(request) => check(request.url)}
      onNavigationStateChange={(state) => void check(state.url)}
      onLoadEnd={() => {
        if (mode === 'signOut') finish(onSignedOut);
      }}
      onError={() =>
        finish(() => onFail("Couldn't open Riot's sign-in page. Check your connection, then try again."))
      }
      style={{ flex: 1 }}
    />
  );
}
