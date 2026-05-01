import React from 'react';
import { StyleSheet, View } from 'react-native';
import { IconButton, Text, useTheme } from 'react-native-paper';

interface Props {
  current: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
}

export function PageControls({ current, total, onPrev, onNext }: Props) {
  const theme = useTheme();
  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      <IconButton icon="chevron-left" onPress={onPrev} disabled={current <= 1} />
      <Text style={[styles.text, { color: theme.colors.onSurface }]} variant="bodyMedium">{`${current} / ${total}`}</Text>
      <IconButton icon="chevron-right" onPress={onNext} disabled={current >= total} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  text: {
    marginHorizontal: 8,
    fontWeight: '600',
  },
});
