import React from 'react';
import { StyleSheet } from 'react-native';
import { Appbar, Switch } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePdfSettings } from '../hooks/usePdfSettings';

interface Props {
  title: string;
  canGoBack?: boolean;
  onBack?: () => void;
}

export function Header({ title, canGoBack, onBack }: Props) {
  const { nightMode, toggleNightMode } = usePdfSettings();
  const insets = useSafeAreaInsets();

  return (
    <Appbar.Header style={[styles.appbar,{paddingTop: insets.top + 5}]} statusBarHeight={0}>
      {canGoBack && <Appbar.BackAction onPress={onBack} />}
      <Appbar.Content title={title} titleStyle={styles.title} />
      <Switch
        value={nightMode}
        onValueChange={toggleNightMode}
        style={styles.switch}
      />
    </Appbar.Header>
  );
}

const styles = StyleSheet.create({
  appbar: { paddingHorizontal: 4, elevation: 4, marginBottom: 8 },
  title: { fontSize: 16, fontWeight: '600' },
  switch: { marginRight: 8 },
});
