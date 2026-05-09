import React, { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, Image, TouchableOpacity,
  Modal, Dimensions, ActivityIndicator, RefreshControl,
} from 'react-native';
import { useRoute, RouteProp } from '@react-navigation/native';
import { useFocusEffect } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/types';
import { listCaptures, listAllLaminas, Capture, Detection, Lamina } from '../api/client';

type Route = RouteProp<RootStackParamList, 'History'>;

const GENUS_COLORS: Record<string, string> = {
  aedes: '#e53e3e', culex: '#3182ce', anopheles: '#d69e2e', culiseta: '#805ad5',
};

function genusColor(species: string) {
  return GENUS_COLORS[species.split('_')[0]] ?? '#718096';
}
function groupSpecies(dets: Detection[]) {
  const acc: Record<string, number> = {};
  for (const d of dets) { const s = d.species || 'desconocida'; acc[s] = (acc[s] ?? 0) + 1; }
  return Object.entries(acc).sort((a, b) => b[1] - a[1]);
}
function fmtDate(ts: string) {
  const d = new Date(ts);
  return d.toLocaleDateString('es', { day: '2-digit', month: 'short', year: 'numeric' }) +
    '  ' + d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
}
function fmtShort(ts?: string) {
  if (!ts) return '—';
  return new Date(ts).toLocaleDateString('es', { day: '2-digit', month: 'short', year: 'numeric' });
}

const PAGE = 20;

type ListItem =
  | { type: 'separator'; lamina: Lamina; count: number }
  | { type: 'capture';   capture: Capture; lamina_id: string };

export default function HistoryScreen() {
  const route = useRoute<Route>();
  const { lamina } = route.params;

  const [mode, setMode]             = useState<'single' | 'all'>('single');
  const [items, setItems]           = useState<ListItem[]>([]);
  const [visible, setVisible]       = useState<ListItem[]>([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [zoomUri, setZoomUri]       = useState<string | null>(null);
  const [expanded, setExpanded]     = useState<Set<string>>(new Set());

  const loadSingle = useCallback(async () => {
    const data = await listCaptures(lamina.lamina_id, 200);
    const sorted = data.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
    const result: ListItem[] = sorted.map(c => ({
      type: 'capture', capture: c, lamina_id: lamina.lamina_id,
    }));
    return result;
  }, [lamina.lamina_id]);

  const loadAll = useCallback(async () => {
    const laminas = await listAllLaminas();
    const result: ListItem[] = [];
    for (const lam of laminas) {
      const caps = await listCaptures(lam.lamina_id, 200);
      const sorted = caps.sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
      result.push({ type: 'separator', lamina: lam, count: sorted.length });
      for (const c of sorted) {
        result.push({ type: 'capture', capture: c, lamina_id: lam.lamina_id });
      }
    }
    return result;
  }, []);

  const load = useCallback(async (m: 'single' | 'all' = mode) => {
    try {
      const result = m === 'single' ? await loadSingle() : await loadAll();
      setItems(result);
      setVisible(result.slice(0, PAGE));
    } catch { /* sin conexión */ } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [mode, loadSingle, loadAll]);

  useFocusEffect(useCallback(() => { load(mode); }, []));

  const switchMode = (m: 'single' | 'all') => {
    if (m === mode) return;
    setMode(m);
    setLoading(true);
    setItems([]);
    setVisible([]);
    load(m);
  };

  const loadMore = () => setVisible(items.slice(0, visible.length + PAGE));

  const toggleExpand = (id: string) =>
    setExpanded(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const captureCount = items.filter(i => i.type === 'capture').length;

  if (loading) return (
    <View style={styles.center}><ActivityIndicator size="large" color="#2d6a4f" /></View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={visible}
        keyExtractor={(item, idx) =>
          item.type === 'separator' ? `sep-${item.lamina.lamina_id}` : `${item.capture.captura_id}-${idx}`
        }
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); load(mode); }}
            colors={['#2d6a4f']}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            {/* Toggle */}
            <View style={styles.toggle}>
              <TouchableOpacity
                style={[styles.toggleBtn, mode === 'single' && styles.toggleActive]}
                onPress={() => switchMode('single')}
              >
                <Text style={[styles.toggleText, mode === 'single' && styles.toggleTextActive]}>
                  Esta lámina
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.toggleBtn, mode === 'all' && styles.toggleActive]}
                onPress={() => switchMode('all')}
              >
                <Text style={[styles.toggleText, mode === 'all' && styles.toggleTextActive]}>
                  Todas las láminas
                </Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.headerCount}>
              {captureCount} captura{captureCount !== 1 ? 's' : ''} registradas
            </Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>📋</Text>
            <Text style={styles.emptyText}>Sin capturas registradas.</Text>
          </View>
        }
        ListFooterComponent={
          visible.length < items.length ? (
            <TouchableOpacity style={styles.loadMoreBtn} onPress={loadMore}>
              <Text style={styles.loadMoreText}>
                Cargar más ({items.length - visible.length} restantes)
              </Text>
            </TouchableOpacity>
          ) : null
        }
        renderItem={({ item }) => {
          // ── Separador de lámina ──────────────────────────────────────────
          if (item.type === 'separator') {
            const lam = item.lamina;
            return (
              <View style={styles.separator}>
                <View style={styles.separatorLine} />
                <View style={styles.separatorBadge}>
                  <Text style={styles.separatorId}>{lam.lamina_id}</Text>
                  {lam.nombre && lam.nombre !== lam.lamina_id && (
                    <Text style={styles.separatorName}>{lam.nombre}</Text>
                  )}
                  <Text style={styles.separatorDates}>
                    {fmtShort(lam.inicio)} — {lam.activa ? 'activa' : fmtShort(lam.fin)}
                    {'  ·  '}{item.count} capturas
                  </Text>
                  <View style={[styles.activePill, { backgroundColor: lam.activa ? '#f0faf4' : '#f7fafc' }]}>
                    <Text style={[styles.activePillText, { color: lam.activa ? '#2d6a4f' : '#a0aec0' }]}>
                      {lam.activa ? '● Activa' : '○ Archivada'}
                    </Text>
                  </View>
                </View>
                <View style={styles.separatorLine} />
              </View>
            );
          }

          // ── Captura ──────────────────────────────────────────────────────
          const cap      = item.capture;
          const species  = groupSpecies(cap.detections ?? []);
          const isExp    = expanded.has(cap.captura_id);
          const preview  = isExp ? species : species.slice(0, 3);

          return (
            <View style={styles.card}>
              <TouchableOpacity onPress={() => setZoomUri(cap.annotated_url)} activeOpacity={0.88}>
                <Image source={{ uri: cap.annotated_url }} style={styles.thumb} resizeMode="cover" />
                <View style={styles.thumbOverlay}>
                  <Text style={styles.thumbHint}>🔍 ampliar</Text>
                </View>
              </TouchableOpacity>

              <View style={styles.info}>
                <Text style={styles.ts}>{fmtDate(cap.timestamp)}</Text>
                <View style={styles.countsRow}>
                  <View style={styles.countBadge}>
                    <Text style={styles.countVal}>{cap.new_count ?? 0}</Text>
                    <Text style={styles.countLbl}>nuevos</Text>
                  </View>
                  <View style={styles.countBadge}>
                    <Text style={styles.countVal}>{(cap.detections ?? []).length}</Text>
                    <Text style={styles.countLbl}>detectados</Text>
                  </View>
                </View>
                {species.length > 0 && (
                  <>
                    <View style={styles.speciesWrap}>
                      {preview.map(([sp, n]) => (
                        <View key={sp} style={[styles.pill, { borderLeftColor: genusColor(sp) }]}>
                          <View style={[styles.pillDot, { backgroundColor: genusColor(sp) }]} />
                          <Text style={styles.pillText} numberOfLines={1}>
                            {sp.replace(/_/g, ' ')}
                          </Text>
                          <Text style={[styles.pillCount, { color: genusColor(sp) }]}>×{n}</Text>
                        </View>
                      ))}
                    </View>
                    {species.length > 3 && (
                      <TouchableOpacity onPress={() => toggleExpand(cap.captura_id)}>
                        <Text style={styles.expandBtn}>
                          {isExp ? '▲ Mostrar menos' : `▼ Ver ${species.length - 3} más`}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </>
                )}
              </View>
            </View>
          );
        }}
      />

      <Modal visible={!!zoomUri} transparent animationType="fade" onRequestClose={() => setZoomUri(null)}>
        <TouchableOpacity style={styles.zoomOverlay} onPress={() => setZoomUri(null)} activeOpacity={1}>
          <Image source={{ uri: zoomUri ?? '' }} style={styles.zoomImg} resizeMode="contain" />
          <Text style={styles.zoomClose}>✕ Cerrar</Text>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  container:        { flex: 1, backgroundColor: '#f0f4f8' },
  center:           { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list:             { padding: 14, paddingBottom: 40 },
  header:           { marginBottom: 16 },
  toggle:           { flexDirection: 'row', backgroundColor: '#e2e8f0', borderRadius: 10, padding: 3, marginBottom: 10 },
  toggleBtn:        { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  toggleActive:     { backgroundColor: 'white', shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4, elevation: 2 },
  toggleText:       { fontSize: 13, color: '#718096', fontWeight: '500' },
  toggleTextActive: { color: '#2d6a4f', fontWeight: '700' },
  headerCount:      { fontSize: 12, color: '#a0aec0' },
  separator:        { flexDirection: 'row', alignItems: 'center', marginVertical: 16, gap: 10 },
  separatorLine:    { flex: 1, height: 1, backgroundColor: '#cbd5e0' },
  separatorBadge:   { backgroundColor: '#edf2f7', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8, alignItems: 'center', gap: 2 },
  separatorId:      { fontSize: 15, fontWeight: '700', color: '#1a202c' },
  separatorName:    { fontSize: 12, color: '#718096' },
  separatorDates:   { fontSize: 11, color: '#a0aec0', marginTop: 2 },
  activePill:       { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2, marginTop: 4 },
  activePillText:   { fontSize: 11, fontWeight: '600' },
  card:             { backgroundColor: 'white', borderRadius: 14, marginBottom: 14, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.07, shadowRadius: 6, elevation: 2 },
  thumb:            { width: '100%', height: (width - 28) * 0.56, backgroundColor: '#1a202c' },
  thumbOverlay:     { position: 'absolute', bottom: 8, right: 10 },
  thumbHint:        { fontSize: 11, color: 'rgba(255,255,255,0.9)', backgroundColor: 'rgba(0,0,0,0.4)', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 8 },
  info:             { padding: 14 },
  ts:               { fontSize: 12, color: '#718096', marginBottom: 10 },
  countsRow:        { flexDirection: 'row', gap: 10, marginBottom: 12 },
  countBadge:       { backgroundColor: '#f7fafc', borderRadius: 10, paddingHorizontal: 16, paddingVertical: 8, alignItems: 'center' },
  countVal:         { fontSize: 22, fontWeight: '700', color: '#2d6a4f' },
  countLbl:         { fontSize: 10, color: '#718096', marginTop: 1 },
  speciesWrap:      { gap: 6 },
  pill:             { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f7fafc', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, borderLeftWidth: 3, gap: 6 },
  pillDot:          { width: 7, height: 7, borderRadius: 4 },
  pillText:         { flex: 1, fontSize: 13, color: '#1a202c', textTransform: 'capitalize' },
  pillCount:        { fontSize: 13, fontWeight: '700' },
  expandBtn:        { fontSize: 12, color: '#2d6a4f', fontWeight: '600', marginTop: 8, paddingVertical: 2 },
  loadMoreBtn:      { backgroundColor: 'white', borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 4, borderWidth: 1, borderColor: '#e2e8f0' },
  loadMoreText:     { color: '#2d6a4f', fontWeight: '600', fontSize: 14 },
  empty:            { alignItems: 'center', paddingTop: 60, gap: 12 },
  emptyIcon:        { fontSize: 40 },
  emptyText:        { color: '#a0aec0', fontSize: 15, textAlign: 'center' },
  zoomOverlay:      { flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', justifyContent: 'center', alignItems: 'center' },
  zoomImg:          { width: '100%', height: '85%' },
  zoomClose:        { color: 'white', marginTop: 16, fontSize: 16, fontWeight: '600' },
});
