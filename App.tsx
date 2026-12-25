import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import AppUI from './src/AppUI';
import { fetchShop, SessionExpired, type Shop, type Tokens } from './src/riot';
import { RiotWebView } from './src/RiotWebView';
import { sampleShop } from './src/sample';

// Same as --background and --foreground in src/global.css.
const background = '#09090B';
const foreground = '#FAFAFA';

// The web build only exists to preview the layout; Riot sign-in needs the phone's web view.
const canSignIn = Platform.OS !== 'web';

type WebMode = 'restore' | 'signIn' | 'signOut' | null;

function Main() {
  const insets = useSafeAreaInsets();
  const [web, setWeb] = useState<WebMode>(canSignIn ? 'restore' : null);
  const [shop, setShop] = useState<Shop | null>(null);
  const [sample, setSample] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const tokens = useRef<Tokens | null>(null);

  const run = useCallback(async (load: () => Promise<Shop>) => {
    setLoading(true);
    setMessage(null);
    try {
      setShop(await load());
    } catch (e) {
      if (e instanceof SessionExpired) tokens.current = null;
      setMessage(e instanceof Error ? e.message : 'Something went wrong. Try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  const refresh = useCallback(() => {
    if (loading || web) return;
    setMessage(null);
    if (sample) void run(sampleShop);
    else if (tokens.current && tokens.current.expiresAt > Date.now() + 60000) {
      const current = tokens.current;
      void run(() => fetchShop(current));
    } else setWeb('restore');
  }, [loading, web, sample, run]);

  // Coming back to the app after the daily reset loads the new shop.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && shop && !sample && Date.now() >= shop.dailyEndsAt) refresh();
    });
    return () => sub.remove();
  }, [shop, sample, refresh]);

  const webView = web && (
    <RiotWebView
      key={web}
      mode={web}
      onTokens={(t) => {
        tokens.current = t;
        setWeb(null);
        void run(() => fetchShop(t));
      }}
      onNeedsSignIn={() => {
        setWeb(null);
        setShop(null);
      }}
      onSignedOut={() => {
        tokens.current = null;
        setWeb(null);
        setShop(null);
      }}
      onFail={(text) => {
        setWeb(null);
        setMessage(text);
      }}
    />
  );

  const signingIn = web === 'signIn';
  const busy = loading || (web !== null && !signingIn);

  return (
    <View style={styles.fill}>
      <StatusBar style="light" />
      <AppUI
        shop={shop}
        sample={sample}
        busy={busy}
        notice={message}
        canSignIn={canSignIn}
        insetTop={insets.top}
        insetBottom={insets.bottom}
        onSignIn={async () => {
          setMessage(null);
          setSample(false);
          setWeb('signIn');
        }}
        onSample={async () => {
          setSample(true);
          void run(sampleShop);
        }}
        onRefresh={async () => refresh()}
        onLeave={async () => {
          setMessage(null);
          if (sample) {
            setSample(false);
            setShop(null);
          } else if (!busy) setWeb('signOut');
        }}
        dom={{ style: styles.fill, contentInsetAdjustmentBehavior: 'never' }}
      />
      {webView &&
        (signingIn ? (
          <SafeAreaView style={styles.signIn}>
            <Pressable accessibilityRole="button" onPress={() => setWeb(null)} style={styles.cancel}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            {webView}
          </SafeAreaView>
        ) : (
          <View style={styles.hidden} pointerEvents="none">
            {webView}
          </View>
        ))}
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider style={{ backgroundColor: background }}>
      <Main />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: background },
  signIn: { position: 'absolute', inset: 0, backgroundColor: background },
  cancel: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 16, alignSelf: 'flex-start' },
  cancelText: { fontSize: 17, color: foreground },
  hidden: { position: 'absolute', width: 1, height: 1, opacity: 0 },
});
