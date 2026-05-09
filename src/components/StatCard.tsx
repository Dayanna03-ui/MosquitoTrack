import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

type Props = { value: string | number; label: string; danger?: boolean };

export default function StatCard({ value, label, danger }: Props) {
  return (
    <View style={styles.box}>
      <Text style={[styles.val, danger && styles.danger]}>{value}</Text>
      <Text style={styles.lbl}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box:    { flex: 1, backgroundColor: '#f7fafc', borderRadius: 10, padding: 10, alignItems: 'center' },
  val:    { fontSize: 22, fontWeight: '700', color: '#2d6a4f' },
  danger: { color: '#e53e3e' },
  lbl:    { fontSize: 11, color: '#718096', marginTop: 2, textAlign: 'center' },
});
