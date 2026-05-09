import React, { useState } from 'react';
import {
  View, Text, StyleSheet, Modal, TouchableOpacity,
  ActivityIndicator, TouchableWithoutFeedback,
} from 'react-native';
import { resetLamina, Lamina } from '../api/client';

type Props = {
  visible:   boolean;
  lamina:    Lamina | null;
  onCancel:  () => void;
  onSuccess: () => void;
};

type Step = 1 | 2 | 3;

const STEPS: Record<Step, { title: string; body: string; confirm: string }> = {
  1: {
    title:   'Paso 1 de 3 — Confirmar intención',
    body:    '¿Confirmas que vas a retirar la lámina actual y colocar una nueva?',
    confirm: 'Sí, voy a cambiarla',
  },
  2: {
    title:   'Paso 2 de 3 — Realizar el cambio',
    body:    'Retira la lámina usada e instala la lámina nueva en la trampa.\n\nToca "Lámina instalada" cuando esté lista.',
    confirm: 'Lámina instalada ✓',
  },
  3: {
    title:   'Paso 3 de 3 — Confirmar reinicio',
    body:    'El conteo acumulado y el grid de llenado se reiniciarán a cero.\n\n¿Confirmas el reinicio?',
    confirm: 'Confirmar reinicio',
  },
};

export default function ChangeLaminaFlow({ visible, lamina, onCancel, onSuccess }: Props) {
  const [step, setStep]       = useState<Step>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  const handleCancel = () => {
    setStep(1);
    setError('');
    onCancel();
  };

  const handleConfirm = async () => {
    if (step < 3) {
      setStep((s) => (s + 1) as Step);
      return;
    }
    // Paso 3 — ejecutar reset
    if (!lamina) return;
    setLoading(true);
    setError('');
    try {
      await resetLamina(lamina.lamina_id);
      setStep(1);
      onSuccess();
    } catch (e: any) {
      setError('Error al reiniciar: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  const current = STEPS[step];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleCancel}>
      <TouchableWithoutFeedback onPress={() => {}}>
        <View style={styles.overlay}>
          <View style={styles.card}>

            {/* Indicador de pasos */}
            <View style={styles.stepRow}>
              {([1, 2, 3] as Step[]).map(n => (
                <View key={n} style={[styles.stepDot, n <= step && styles.stepDotActive]}>
                  <Text style={[styles.stepNum, n <= step && styles.stepNumActive]}>{n}</Text>
                </View>
              ))}
              <View style={[styles.stepLine, step >= 2 && styles.stepLineActive]} />
              <View style={[styles.stepLine, styles.stepLineRight, step >= 3 && styles.stepLineActive]} />
            </View>

            {/* Título */}
            <Text style={styles.title}>{current.title}</Text>

            {/* Cuerpo */}
            <View style={styles.bodyBox}>
              <Text style={styles.body}>{current.body}</Text>
            </View>

            {/* Error */}
            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            {/* Aviso de pausa */}
            <View style={styles.pauseNote}>
              <Text style={styles.pauseNoteText}>
                ⏸ Sistema pausado — no se registrarán capturas hasta completar el cambio
              </Text>
            </View>

            {/* Botones */}
            <View style={styles.btnRow}>
              <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel} disabled={loading}>
                <Text style={styles.cancelBtnText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmBtn, step === 3 && styles.confirmBtnDanger, loading && styles.btnDisabled]}
                onPress={handleConfirm}
                disabled={loading}
              >
                {loading
                  ? <ActivityIndicator color="white" size="small" />
                  : <Text style={styles.confirmBtnText}>{current.confirm}</Text>
                }
              </TouchableOpacity>
            </View>

          </View>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay:           { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  card:              { backgroundColor: 'white', borderRadius: 16, padding: 22, width: '100%', maxWidth: 360 },
  stepRow:           { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 20, position: 'relative' },
  stepDot:           { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: '#cbd5e0', alignItems: 'center', justifyContent: 'center', backgroundColor: 'white', zIndex: 1 },
  stepDotActive:     { borderColor: '#2d6a4f', backgroundColor: '#2d6a4f' },
  stepNum:           { fontSize: 13, fontWeight: '700', color: '#a0aec0' },
  stepNumActive:     { color: 'white' },
  stepLine:          { position: 'absolute', height: 2, backgroundColor: '#e2e8f0', width: '28%', left: '22%' },
  stepLineRight:     { left: 'auto' as any, right: '22%' },
  stepLineActive:    { backgroundColor: '#2d6a4f' },
  title:             { fontSize: 14, fontWeight: '700', color: '#718096', textAlign: 'center', marginBottom: 16, textTransform: 'uppercase', letterSpacing: 0.5 },
  bodyBox:           { backgroundColor: '#f7fafc', borderRadius: 10, padding: 16, marginBottom: 14 },
  body:              { fontSize: 15, color: '#1a202c', lineHeight: 22, textAlign: 'center' },
  errorText:         { color: '#c53030', fontSize: 13, textAlign: 'center', marginBottom: 8 },
  pauseNote:         { backgroundColor: '#fff5f5', borderRadius: 8, padding: 10, marginBottom: 16, borderWidth: 1, borderColor: '#fed7d7' },
  pauseNoteText:     { fontSize: 12, color: '#c53030', textAlign: 'center', lineHeight: 17 },
  btnRow:            { flexDirection: 'row', gap: 10 },
  cancelBtn:         { flex: 1, paddingVertical: 12, backgroundColor: '#edf2f7', borderRadius: 10, alignItems: 'center' },
  cancelBtnText:     { color: '#4a5568', fontWeight: '600', fontSize: 14 },
  confirmBtn:        { flex: 1, paddingVertical: 12, backgroundColor: '#2d6a4f', borderRadius: 10, alignItems: 'center' },
  confirmBtnDanger:  { backgroundColor: '#c53030' },
  confirmBtnText:    { color: 'white', fontWeight: '700', fontSize: 14 },
  btnDisabled:       { opacity: 0.6 },
});
