import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, TouchableOpacity, ActivityIndicator } from 'react-native';

type Props = {
  visible:         boolean;
  creating:        boolean;
  onCreateLamina:  () => void;
  onCancel:        () => void;
};

export default function PauseBanner({ visible, creating, onCreateLamina, onCancel }: Props) {
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(opacity, {
      toValue:         visible ? 1 : 0,
      duration:        250,
      useNativeDriver: true,
    }).start();
  }, [visible]);

  if (!visible) return null;

  return (
    <Animated.View style={[styles.banner, { opacity }]}>
      <View style={styles.top}>
        <Text style={styles.icon}>⏸</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Sistema pausado</Text>
          <Text style={styles.sub}>
            Instala la nueva lámina en la trampa y luego presiona el botón
          </Text>
        </View>
      </View>
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.cancelBtn}
          onPress={onCancel}
          disabled={creating}
        >
          <Text style={styles.cancelText}>Cancelar</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.createBtn, creating && { opacity: 0.7 }]}
          onPress={onCreateLamina}
          disabled={creating}
        >
          {creating
            ? <ActivityIndicator color="white" size="small" />
            : <Text style={styles.createText}>✓ Lámina instalada — crear nueva</Text>
          }
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  banner:     { backgroundColor: '#c53030', paddingHorizontal: 16, paddingVertical: 12 },
  top:        { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 10 },
  icon:       { fontSize: 18, marginTop: 1 },
  title:      { color: 'white', fontWeight: '700', fontSize: 13 },
  sub:        { color: 'rgba(255,255,255,0.85)', fontSize: 11, marginTop: 2, lineHeight: 15 },
  actions:    { flexDirection: 'row', gap: 8 },
  cancelBtn:  { flex: 1, backgroundColor: 'rgba(255,255,255,0.15)', paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  cancelText: { color: 'white', fontWeight: '600', fontSize: 12 },
  createBtn:  { flex: 2, backgroundColor: 'rgba(255,255,255,0.25)', paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  createText: { color: 'white', fontWeight: '700', fontSize: 12 },
});
