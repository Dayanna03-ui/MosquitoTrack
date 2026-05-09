import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Image, Modal,
  TouchableOpacity, Dimensions, RefreshControl, ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { getLamina, listCaptures, listLaminas, getLatestSensor, resetLamina, createLamina, Lamina, Capture, SensorReading, ping } from '../api/client';
import { RootStackParamList } from '../navigation/types';
import StatCard from '../components/StatCard';
import FillBar from '../components/FillBar';
import AppDrawer from '../components/AppDrawer';
import PauseBanner from '../components/PauseBanner';
import AnophelesBanner from '../components/AnophelesBanner';
import RestoreModal from '../components/RestoreModal';
import SensorCard from '../components/SensorCard';
import { AnophelesAlert } from '../api/client';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const AUTO_REFRESH_MS  = 30_000;
const SENSOR_REFRESH_MS = 10_000;

export default function HomeScreen() {
  const nav = useNavigation<Nav>();

  const [active, setActive]         = useState<Lamina | null>(null);
  const [lastCapture, setLastCapture] = useState<Capture | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading]       = useState(true);
  const [warm, setWarm]             = useState<'checking' | 'ok' | 'offline'>('checking');
  const [zoomVisible, setZoomVisible]     = useState(false);
  const [drawerOpen, setDrawerOpen]       = useState(false);
  const [paused, setPaused]               = useState(false);
  const [creating, setCreating]           = useState(false);
  const [restoreOpen, setRestoreOpen]     = useState(false);
  const [anophelesAlert, setAnophelesAlert] = useState<AnophelesAlert>(null);
  const [sensorReading, setSensorReading]   = useState<SensorReading | null>(null);

  const timerRef       = useRef<ReturnType<typeof setInterval> | null>(null);
  const sensorTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Carga de datos ──────────────────────────────────────────────────────────

  const loadLaminas = useCallback(async () => {
    try { return await listLaminas(); }
    catch { return []; }
  }, []);

  const loadActive = useCallback(async (lam: Lamina) => {
    try {
      const [fresh, captures] = await Promise.all([
        getLamina(lam.lamina_id),
        listCaptures(lam.lamina_id),
      ]);
      setActive(fresh);
      setSensorReading(fresh.last_sensor ?? null);
      const sorted = (captures as Capture[]).sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
      const latest = sorted[0] ?? null;
      setLastCapture(latest);
      setAnophelesAlert(latest?.anopheles_alert ?? null);
    } catch { /* sin conexión */ }
  }, []);

  const refresh = useCallback(async (showSpinner = false) => {
    if (showSpinner) setRefreshing(true);
    const data = await loadLaminas();
    const current = active ?? data[0] ?? null;
    if (current) {
      const found = data.find(l => l.lamina_id === current.lamina_id) ?? current;
      await loadActive(found);
    }
    setRefreshing(false);
    setLoading(false);
  }, [active, loadLaminas, loadActive]);

  // Primera carga
  useFocusEffect(useCallback(() => {
    setLoading(true);
    ping().then(ok => setWarm(ok ? 'ok' : 'offline'));
    refresh();
  }, []));


  // Auto-refresh lámina — se detiene mientras el sistema está pausado
  useEffect(() => {
    if (paused) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    timerRef.current = setInterval(() => refresh(), AUTO_REFRESH_MS);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [refresh, paused]);

  // Polling sensor — independiente de lámina, siempre activo
  useEffect(() => {
    const fetchSensor = async () => {
      try {
        const s = await getLatestSensor();
        setSensorReading(s);
      } catch { /* sin conexión */ }
    };
    fetchSensor();
    sensorTimerRef.current = setInterval(fetchSensor, SENSOR_REFRESH_MS);
    return () => { if (sensorTimerRef.current) clearInterval(sensorTimerRef.current); };
  }, []);


  // ── Cambio de lámina ────────────────────────────────────────────────────────

  const startChangeLamina = useCallback(() => {
    setDrawerOpen(false);
    setPaused(true);
  }, []);

  const cancelChangeLamina = useCallback(() => {
    setPaused(false);
  }, []);

  const handleCreateNewLamina = useCallback(async () => {
    if (!active) return;
    setCreating(true);
    try {
      await resetLamina(active.lamina_id);
      const nueva = await createLamina(undefined, undefined, active.lamina_id);
      setActive(nueva);
      setLastCapture(null);
      setAnophelesAlert(null);
      setSensorReading(null);
      setPaused(false);
    } catch { /* sin conexión */ }
    finally { setCreating(false); }
  }, [active]);

  // ── Render ──────────────────────────────────────────────────────────────────

  const fill = parseFloat(String(active?.fill_percent ?? 0));
  const warmColor = warm === 'ok' ? '#52b788' : warm === 'offline' ? '#e53e3e' : '#f6ad55';

  if (loading) return (
    <View style={styles.center}><ActivityIndicator size="large" color="#2d6a4f" /></View>
  );

  return (
    <View style={styles.root}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={[styles.warmDot, { backgroundColor: warmColor }]} />
          <Text style={styles.headerTitle}>MosquitoTrack</Text>
        </View>
        <Text style={styles.headerLamina} numberOfLines={1}>
          {active?.lamina_id ?? '—'}
        </Text>
        <TouchableOpacity onPress={() => refresh(true)} style={styles.refreshBtn}>
          <Text style={styles.refreshIcon}>🔄</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setDrawerOpen(true)} style={styles.menuBtn}>
          <Text style={styles.menuIcon}>☰</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => refresh(true)}
            colors={['#2d6a4f']}
          />
        }
      >
        {/* Imagen anotada */}
        {lastCapture?.annotated_url ? (
          <TouchableOpacity onPress={() => setZoomVisible(true)} activeOpacity={0.92}>
            <Image
              source={{ uri: lastCapture.annotated_url }}
              style={styles.annImage}
              resizeMode="contain"
            />
            <Text style={styles.imageHint}>Toca para ampliar · Desliza para actualizar</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.placeholder}>
            <Text style={styles.placeholderIcon}>🪤</Text>
            <Text style={styles.placeholderText}>
              {active
                ? 'Sin capturas aún.\nLas imágenes aparecerán aquí cuando se registre una captura desde la web.'
                : 'Selecciona una lámina desde el menú ☰'}
            </Text>
          </View>
        )}

        {/* Alerta Anopheles */}
        <AnophelesBanner
          alert={anophelesAlert}
          laminaName={active?.nombre ?? active?.lamina_id}
          captureTimestamp={lastCapture?.timestamp}
          onDismiss={() => setAnophelesAlert(null)}
        />

        {/* Sensor ambiental */}
        <SensorCard sensor={sensorReading} />

        {/* Stats */}
        {active && (
          <View style={styles.statsCard}>
            <View style={styles.statsRow}>
              <StatCard value={lastCapture?.new_count ?? '—'} label="Últimos nuevos" />
              <View style={{ width: 8 }} />
              <StatCard
                value={`${fill.toFixed(1)}%`}
                label="Llenado"
                danger={fill >= 70}
              />
            </View>
            <FillBar percent={fill} />
            {active.should_change && (
              <View style={styles.alertBanner}>
                <Text style={styles.alertText}>⚠️ Lámina llena — cámbiala desde el menú</Text>
              </View>
            )}
            {lastCapture && (
              <Text style={styles.lastTs}>
                Última captura: {new Date(lastCapture.timestamp).toLocaleString('es', {
                  day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
                })}
              </Text>
            )}
          </View>
        )}
      </ScrollView>

      {/* Zoom modal */}
      <Modal visible={zoomVisible} transparent animationType="fade" onRequestClose={() => setZoomVisible(false)}>
        <TouchableOpacity style={styles.zoomOverlay} onPress={() => setZoomVisible(false)} activeOpacity={1}>
          <Image source={{ uri: lastCapture?.annotated_url ?? '' }} style={styles.zoomImg} resizeMode="contain" />
          <Text style={styles.zoomClose}>✕ Cerrar</Text>
        </TouchableOpacity>
      </Modal>

      {/* Banner de pausa */}
      <PauseBanner
        visible={paused}
        creating={creating}
        onCreateLamina={handleCreateNewLamina}
        onCancel={cancelChangeLamina}
      />

      {/* Drawer */}
      <AppDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        activeLamina={active}
        onOpenHistory={() => {
          setDrawerOpen(false);
          if (active) nav.navigate('History', { lamina: active });
        }}
        onOpenReport={() => {
          setDrawerOpen(false);
          if (active) nav.navigate('Report', { lamina: active });
        }}
        onStartChangeLamina={startChangeLamina}
        onRestoreLamina={() => setRestoreOpen(true)}
      />

      {/* Modal de restauración */}
      <RestoreModal
        visible={restoreOpen}
        activeLamina={active}
        onCancel={() => setRestoreOpen(false)}
        onRestored={(restored) => {
          setActive(restored);
          setLastCapture(null);
          setAnophelesAlert(null);
          setRestoreOpen(false);
          refresh();
        }}
      />
    </View>
  );
}

const { width, height } = Dimensions.get('window');

const styles = StyleSheet.create({
  root:            { flex: 1, backgroundColor: '#f0f4f8' },
  center:          { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header:          { flexDirection: 'row', alignItems: 'center', backgroundColor: '#2d6a4f', paddingHorizontal: 16, paddingVertical: 12, paddingTop: 48 },
  headerLeft:      { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  warmDot:         { width: 8, height: 8, borderRadius: 4 },
  headerTitle:     { color: 'white', fontWeight: '700', fontSize: 16 },
  headerLamina:    { color: 'rgba(255,255,255,0.75)', fontSize: 13, flex: 1, textAlign: 'center' },
  refreshBtn:      { padding: 4, marginRight: 4 },
  refreshIcon:     { fontSize: 18 },
  menuBtn:         { padding: 4 },
  menuIcon:        { color: 'white', fontSize: 22 },
  content:         { paddingBottom: 32 },
  annImage:        { width, height: width * 0.85, backgroundColor: '#1a202c' },
  imageHint:       { textAlign: 'center', color: '#a0aec0', fontSize: 11, paddingVertical: 5, backgroundColor: '#f0f4f8' },
  placeholder:     { width, height: width * 0.85, backgroundColor: '#e2e8f0', justifyContent: 'center', alignItems: 'center', padding: 32 },
  placeholderIcon: { fontSize: 52, marginBottom: 16 },
  placeholderText: { color: '#718096', fontSize: 14, textAlign: 'center', lineHeight: 22 },
  statsCard:       { margin: 14, backgroundColor: 'white', borderRadius: 14, padding: 16, shadowColor: '#000', shadowOpacity: 0.07, shadowRadius: 6, elevation: 2 },
  statsRow:        { flexDirection: 'row', marginBottom: 10 },
  alertBanner:     { backgroundColor: '#fff5f5', borderRadius: 8, padding: 10, marginTop: 10, borderWidth: 1, borderColor: '#fed7d7' },
  alertText:       { color: '#c53030', fontSize: 13 },
  lastTs:          { fontSize: 11, color: '#a0aec0', marginTop: 8, textAlign: 'right' },
  zoomOverlay:     { flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', justifyContent: 'center', alignItems: 'center' },
  zoomImg:         { width: '100%', height: '85%' },
  zoomClose:       { color: 'white', marginTop: 16, fontSize: 16, fontWeight: '600' },
});
