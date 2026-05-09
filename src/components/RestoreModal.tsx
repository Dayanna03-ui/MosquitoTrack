import React, { useEffect, useState } from 'react';
import {
  Modal, View, Text, StyleSheet, TouchableOpacity,
  ActivityIndicator, ScrollView,
} from 'react-native';
import { evaluateLaminaMatch, restoreLamina, LaminaMatchResult, Lamina } from '../api/client';

type Props = {
  visible:      boolean;
  activeLamina: Lamina | null;
  onCancel:     () => void;
  onRestored:   (restored: Lamina) => void;
};

export default function RestoreModal({ visible, activeLamina, onCancel, onRestored }: Props) {
  const [loading,   setLoading]   = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [result,    setResult]    = useState<LaminaMatchResult | null>(null);
  const [error,     setError]     = useState('');

  const prevId = activeLamina?.previous_lamina_id ?? '';

  useEffect(() => {
    if (!visible || !activeLamina || !prevId) return;
    setResult(null); setError(''); setLoading(true);
    evaluateLaminaMatch(activeLamina.lamina_id, prevId)
      .then(setResult)
      .catch(() => setError('No se pudo evaluar la coincidencia.'))
      .finally(() => setLoading(false));
  }, [visible, activeLamina]);

  const handleRestore = async () => {
    if (!activeLamina || !prevId) return;
    setRestoring(true);
    try {
      const restored = await restoreLamina(activeLamina.lamina_id, prevId);
      onRestored(restored);
    } catch {
      setError('Error al restaurar la lámina.');
    } finally {
      setRestoring(false);
    }
  };

  const scoreColor = (score: number) =>
    score >= 65 ? '#c53030' : score >= 35 ? '#d69e2e' : '#2d6a4f';

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>Restaurar lámina anterior</Text>
          <Text style={styles.subtitle}>
            Lámina actual: <Text style={styles.bold}>{activeLamina?.lamina_id}</Text>
            {'  →  '}
            Anterior: <Text style={styles.bold}>{prevId || '—'}</Text>
          </Text>

          {loading && (
            <View style={styles.center}>
              <ActivityIndicator size="large" color="#2d6a4f" />
              <Text style={styles.loadingText}>Evaluando coincidencia...</Text>
            </View>
          )}

          {error !== '' && !loading && (
            <Text style={styles.errorText}>{error}</Text>
          )}

          {result && !loading && (
            <ScrollView style={{ marginTop: 12 }}>
              {/* Scores */}
              <View style={styles.scoresRow}>
                <ScorePill label="Solapamiento espacial" value={result.iou_score} />
                <ScorePill label="Coincidencia de especies" value={result.species_score} />
              </View>

              <View style={[styles.overallBox, { borderColor: scoreColor(result.overall_score) }]}>
                <Text style={styles.overallLabel}>Coincidencia global</Text>
                <Text style={[styles.overallValue, { color: scoreColor(result.overall_score) }]}>
                  {result.overall_score.toFixed(0)}%
                </Text>
                <Text style={[styles.recommendation, { color: scoreColor(result.overall_score) }]}>
                  {result.recommendation}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailText}>
                  Detecciones en lámina actual: {result.new_detections}
                </Text>
                <Text style={styles.detailText}>
                  Detecciones en lámina anterior: {result.prev_detections}
                </Text>
              </View>

              <Text style={styles.warningText}>
                ⚠️ La confirmación es siempre manual. Verifica físicamente antes de restaurar.
              </Text>
            </ScrollView>
          )}

          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onCancel} disabled={restoring}>
              <Text style={styles.cancelText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.restoreBtn, (!result || restoring) && { opacity: 0.5 }]}
              onPress={handleRestore}
              disabled={!result || restoring}
            >
              {restoring
                ? <ActivityIndicator color="white" size="small" />
                : <Text style={styles.restoreText}>Confirmar restauración</Text>
              }
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function ScorePill({ label, value }: { label: string; value: number }) {
  const color = value >= 65 ? '#c53030' : value >= 35 ? '#d69e2e' : '#2d6a4f';
  return (
    <View style={styles.pill}>
      <Text style={[styles.pillValue, { color }]}>{value.toFixed(0)}%</Text>
      <Text style={styles.pillLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay:        { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  card:           { backgroundColor: 'white', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24, maxHeight: '85%' },
  title:          { fontSize: 18, fontWeight: '700', color: '#1a202c', marginBottom: 4 },
  subtitle:       { fontSize: 13, color: '#718096', marginBottom: 8 },
  bold:           { fontWeight: '700', color: '#1a202c' },
  center:         { alignItems: 'center', paddingVertical: 24 },
  loadingText:    { marginTop: 12, color: '#718096', fontSize: 13 },
  errorText:      { color: '#c53030', textAlign: 'center', marginVertical: 16 },
  scoresRow:      { flexDirection: 'row', gap: 10, marginBottom: 12 },
  pill:           { flex: 1, backgroundColor: '#f7fafc', borderRadius: 10, padding: 12, alignItems: 'center' },
  pillValue:      { fontSize: 24, fontWeight: '700' },
  pillLabel:      { fontSize: 10, color: '#718096', textAlign: 'center', marginTop: 2 },
  overallBox:     { borderWidth: 2, borderRadius: 12, padding: 14, alignItems: 'center', marginBottom: 12 },
  overallLabel:   { fontSize: 11, color: '#718096', textTransform: 'uppercase', letterSpacing: 0.6 },
  overallValue:   { fontSize: 36, fontWeight: '700', marginTop: 2 },
  recommendation: { fontSize: 13, fontWeight: '600', textAlign: 'center', marginTop: 4 },
  detailRow:      { gap: 2, marginBottom: 12 },
  detailText:     { fontSize: 12, color: '#718096' },
  warningText:    { fontSize: 12, color: '#92400e', backgroundColor: '#fffbeb', padding: 10, borderRadius: 8, marginBottom: 8 },
  actions:        { flexDirection: 'row', gap: 10, marginTop: 16 },
  cancelBtn:      { flex: 1, borderWidth: 1.5, borderColor: '#e2e8f0', borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  cancelText:     { color: '#4a5568', fontWeight: '600' },
  restoreBtn:     { flex: 2, backgroundColor: '#2d6a4f', borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  restoreText:    { color: 'white', fontWeight: '700' },
});
