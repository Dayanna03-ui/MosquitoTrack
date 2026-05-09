import React from 'react';
import { View, StyleSheet } from 'react-native';

type Props = { percent: number };

export default function FillBar({ percent }: Props) {
  const clamped = Math.min(Math.max(percent, 0), 100);
  const hot = clamped >= 70;
  return (
    <View style={styles.track}>
      <View style={[styles.fill, { width: `${clamped}%` as any }, hot && styles.hot]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 7, backgroundColor: '#e2e8f0', borderRadius: 4, overflow: 'hidden' },
  fill:  { height: '100%', backgroundColor: '#52b788', borderRadius: 4 },
  hot:   { backgroundColor: '#e53e3e' },
});
