import * as Linking from 'expo-linking';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { MD3DarkTheme, MD3LightTheme, PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { usePdfStore } from '../src/store/usePdfStore';

function ThemedApp() {
  const [nightMode, setNightMode] = React.useState(false);
  const setPendingUri = usePdfStore((s) => s.setPendingUri);
  const theme = nightMode ? MD3DarkTheme : MD3LightTheme;
  const pendingRef = useRef<string | null>(null);

  useEffect(() => {
    const storeNightMode = usePdfStore.getState().nightMode;
    setNightMode(storeNightMode);
    
    const unsubscribe = usePdfStore.subscribe((state) => {
      setNightMode(state.nightMode);
    });
    
    return unsubscribe;
  }, []);

  const handleUrl = (url: string | null) => {
    if (!url) return;
    const lower = url.toLowerCase();
    const isPdf =
      lower.includes('.pdf') ||
      lower.startsWith('content://') ||
      lower.startsWith('file://');
    if (!isPdf) return;
    pendingRef.current = url;
    setPendingUri(url);
  };

  useEffect(() => {
    Linking.getInitialURL().then(handleUrl);
    const sub = Linking.addEventListener('url', (e) => handleUrl(e.url));
    return () => sub.remove();
  }, []);

  return (
    <PaperProvider theme={theme}>
      <StatusBar style={nightMode ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }} />
    </PaperProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ThemedApp />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
