import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SensorReading } from '../api/client';

type Props = { sensor: SensorReading | null | undefined };

const SEMAPHORE = {
  favorable:   { bg: '#f0faf4', border: '#9ae6b4', dot: '#38a169', text: '#276749' },
  moderate:    { bg: '#fffbeb', border: '#fbd38d', dot: '#d69e2e', text: '#92400e' },
  unfavorable: { bg: '#fff5f5', border: '#feb2b2', dot: '#e53e3e', text: '#c53030' },
};

const LABELS = {
  favorable:   '🟢 Condiciones favorables para Anopheles',
  moderate:    '🟡 Condiciones moderadas',
  unfavorable: '🔴 Condiciones desfavorables',
};

function timeAgo(ts: string): string {
  const diff = Math.floor((Date.now() - new Date(ts).getTime()) / 1000);
  if (diff < 60)  return 'hace un momento';
  if (diff < 3600) return `hace ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `hace ${Math.floor(diff / 3600)} h`;
  return `hace ${Math.floor(diff / 86400)} d`;
}

export default function SensorCard({ sensor }: Props) {
  if (!sensor) return (
    <View style={[styles.card, styles.cardEmpty]}>
      <Text style={styles.emptyIcon}>📡</Text>
      <Text style={styles.emptyText}>Sin datos del sensor{'\n'}ESP32 aún no conectado</Text>
    </View>
  );

  const level   = sensor.condition as keyof typeof SEMAPHORE;
  const palette = SEMAPHORE[level] ?? SEMAPHORE.unfavorable;

  return (
    <View style={[styles.card, { backgroundColor: palette.bg, borderColor: palette.border }]}>
      <View style={styles.header}>
        <Text style={styles.cardTitle}>Condiciones del ambiente</Text>
        <Text style={styles.ts}>{timeAgo(sensor.timestamp)}</Text>
      </View>

      {/* Temperatura y humedad */}
      <View style={styles.metricsRow}>
        <View style={styles.metric}>
          <Text style={styles.metricIcon}>🌡️</Text>
          <Text style={styles.metricValue}>{sensor.temperature.toFixed(1)}°C</Text>
          <Text style={styles.metricLabel}>Temperatura</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.metric}>
          <Text style={styles.metricIcon}>💧</Text>
          <Text style={styles.metricValue}>{sensor.humidity.toFixed(1)}%</Text>
          <Text style={styles.metricLabel}>Humedad</Text>
        </View>
      </View>

      {/* Semáforo */}
      <View style={[styles.semaphore, { borderColor: palette.border }]}>
        <View style={[styles.dot, { backgroundColor: palette.dot }]} />
        <Text style={[styles.semaphoreText, { color: palette.text }]}>
          {LABELS[level]}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card:          { borderWidth: 1.5, borderRadius: 14, padding: 14, marginHorizontal: 14, marginBottom: 14 },
  cardEmpty:     { backgroundColor: '#f7fafc', borderColor: '#e2e8f0', alignItems: 'center', paddingVertical: 20, flexDirection: 'row', justifyContent: 'center', gap: 10 },
  emptyIcon:     { fontSize: 22 },
  emptyText:     { color: '#a0aec0', fontSize: 13, lineHeight: 19 },
  header:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  cardTitle:     { fontSize: 11, fontWeight: '700', color: '#4a5568', textTransform: 'uppercase', letterSpacing: 0.6 },
  ts:            { fontSize: 11, color: '#a0aec0' },
  metricsRow:    { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 12 },
  metric:        { alignItems: 'center', flex: 1 },
  metricIcon:    { fontSize: 22, marginBottom: 4 },
  metricValue:   { fontSize: 24, fontWeight: '700', color: '#1a202c' },
  metricLabel:   { fontSize: 11, color: '#718096', marginTop: 2 },
  divider:       { width: 1, backgroundColor: '#e2e8f0', marginVertical: 4 },
  semaphore:     { flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, paddingTop: 10 },
  dot:           { width: 10, height: 10, borderRadius: 5, flexShrink: 0 },
  semaphoreText: { fontSize: 13, fontWeight: '600', flex: 1 },
});
