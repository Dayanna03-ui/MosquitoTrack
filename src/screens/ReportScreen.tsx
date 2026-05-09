import React, { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Alert, RefreshControl,
} from 'react-native';
import { useRoute, RouteProp } from '@react-navigation/native';
import { useFocusEffect } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/types';
import { listCaptures, listAllLaminas, Capture, Detection, Lamina } from '../api/client';
import { generateAndSharePDF } from '../utils/pdf';
import StatCard from '../components/StatCard';
import FillBar from '../components/FillBar';

type Route = RouteProp<RootStackParamList, 'Report'>;

const GENUS_COLORS: Record<string, string> = {
  aedes: '#e53e3e', culex: '#3182ce', anopheles: '#d69e2e', culiseta: '#805ad5',
};
const GENUS_LABELS: Record<string, string> = {
  aedes: 'Aedes', culex: 'Culex', anopheles: 'Anopheles', culiseta: 'Culiseta',
};

function fmtDate(ts: string) {
  return new Date(ts).toLocaleDateString('es', { day: '2-digit', month: 'short', year: 'numeric' });
}
function fmtFull(ts: string) {
  const d = new Date(ts);
  return d.toLocaleDateString('es', { day: '2-digit', month: 'short', year: 'numeric' }) +
    '  ' + d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
}
function fmtShort(ts?: string) {
  if (!ts) return '—';
  return new Date(ts).toLocaleDateString('es', { day: '2-digit', month: 'short', year: 'numeric' });
}

function buildStats(captures: Capture[]) {
  const bySpecies: Record<string, number> = {};
  const byGenus:   Record<string, number> = {};
  for (const cap of captures) {
    for (const d of (cap.detections ?? []) as Detection[]) {
      const sp    = d.species || 'desconocida';
      const genus = sp.split('_')[0];
      bySpecies[sp]    = (bySpecies[sp] ?? 0) + 1;
      byGenus[genus]   = (byGenus[genus] ?? 0) + 1;
    }
  }
  return {
    species: Object.entries(bySpecies).sort((a, b) => b[1] - a[1]),
    genus:   Object.entries(byGenus).sort((a, b) => b[1] - a[1]),
    total:   Object.values(bySpecies).reduce((a, b) => a + b, 0),
  };
}

type LaminaData = { lamina: Lamina; captures: Capture[] };

export default function ReportScreen() {
  const route = useRoute<Route>();
  const { lamina } = route.params;

  const [mode, setMode]             = useState<'single' | 'all'>('single');
  const [captures, setCaptures]     = useState<Capture[]>([]);
  const [allData, setAllData]       = useState<LaminaData[]>([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting]   = useState(false);

  const loadSingle = useCallback(async () => {
    const data = await listCaptures(lamina.lamina_id, 200);
    setCaptures(data.sort((a, b) =>
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    ));
  }, [lamina.lamina_id]);

  const loadAll = useCallback(async () => {
    const laminas = await listAllLaminas();
    const result: LaminaData[] = [];
    for (const lam of laminas) {
      const caps = await listCaptures(lam.lamina_id, 200);
      result.push({
        lamina: lam,
        captures: caps.sort((a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        ),
      });
    }
    setAllData(result);
  }, []);

  const load = useCallback(async (m: 'single' | 'all' = mode) => {
    try {
      if (m === 'single') await loadSingle();
      else await loadAll();
    } catch { /* sin conexión */ } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [mode, loadSingle, loadAll]);

  useFocusEffect(useCallback(() => { load('single'); }, []));

  const switchMode = (m: 'single' | 'all') => {
    if (m === mode) return;
    setMode(m);
    setLoading(true);
    load(m);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      if (mode === 'single') {
        await generateAndSharePDF(lamina, captures);
      } else {
        // Exportar todas: usa la primera lámina como referencia y pasa todas las capturas
        const allCaptures = allData.flatMap(d => d.captures);
        await generateAndSharePDF(lamina, allCaptures);
      }
    } catch (e: any) {
      Alert.alert('Error al generar PDF', e.message);
    } finally {
      setExporting(false);
    }
  };

  if (loading) return (
    <View style={styles.center}><ActivityIndicator size="large" color="#2d6a4f" /></View>
  );

  const currentCaptures = mode === 'single' ? captures : allData.flatMap(d => d.captures);
  const hasData = currentCaptures.length > 0;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => { setRefreshing(true); load(mode); }}
          colors={['#2d6a4f']}
        />
      }
    >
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

      {/* ── Vista: ESTA LÁMINA ─────────────────────────────────────────────── */}
      {mode === 'single' && (
        <SingleLaminaReport
          lamina={lamina}
          captures={captures}
        />
      )}

      {/* ── Vista: TODAS LAS LÁMINAS ──────────────────────────────────────── */}
      {mode === 'all' && (
        <>
          {/* Resumen global */}
          {(() => {
            const stats = buildStats(currentCaptures);
            const totalCaps = currentCaptures.length;
            return (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Resumen global — {allData.length} láminas</Text>
                <View style={styles.statsRow}>
                  <StatCard value={totalCaps} label="Capturas totales" />
                  <View style={{ width: 8 }} />
                  <StatCard value={stats.total} label="Mosquitos detectados" />
                </View>
                {stats.genus.length > 0 && (
                  <GenusSection stats={stats} />
                )}
              </View>
            );
          })()}

          {/* Sección por lámina */}
          {allData.map(({ lamina: lam, captures: caps }) => (
            <View key={lam.lamina_id} style={styles.laminaSection}>
              <View style={styles.laminaHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.laminaId}>{lam.lamina_id}</Text>
                  {lam.nombre && lam.nombre !== lam.lamina_id && (
                    <Text style={styles.laminaNombre}>{lam.nombre}</Text>
                  )}
                  <Text style={styles.laminaDates}>
                    {fmtShort(lam.inicio)} — {lam.activa ? 'activa' : fmtShort(lam.fin)}
                  </Text>
                </View>
                <View style={[styles.statusPill, { backgroundColor: lam.activa ? '#f0faf4' : '#f7fafc' }]}>
                  <Text style={[styles.statusText, { color: lam.activa ? '#2d6a4f' : '#a0aec0' }]}>
                    {lam.activa ? 'Activa' : 'Archivada'}
                  </Text>
                </View>
              </View>
              <SingleLaminaReport lamina={lam} captures={caps} compact />
            </View>
          ))}
        </>
      )}

      {/* Botón exportar */}
      <TouchableOpacity
        style={[styles.exportBtn, (!hasData || exporting) && styles.exportBtnDisabled]}
        onPress={handleExport}
        disabled={!hasData || exporting}
        activeOpacity={0.8}
      >
        {exporting ? (
          <View style={styles.exportingRow}>
            <ActivityIndicator color="white" size="small" />
            <Text style={styles.exportBtnText}>Generando PDF…</Text>
          </View>
        ) : (
          <Text style={styles.exportBtnText}>
            {!hasData ? 'Sin datos para exportar' : '📄  Exportar PDF'}
          </Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

// ── Componente reutilizable: reporte de una lámina ────────────────────────────

function SingleLaminaReport({ lamina, captures, compact }: {
  lamina: Lamina; captures: Capture[]; compact?: boolean;
}) {
  const fill     = parseFloat(String(lamina.fill_percent ?? 0));
  const stats    = buildStats(captures);
  const firstCap = captures.length ? captures[captures.length - 1] : null;
  const lastCap  = captures.length ? captures[0] : null;

  return (
    <>
      {!compact && (
        <View style={styles.card}>
          <Text style={styles.title}>{lamina.lamina_id}</Text>
          {lamina.nombre && lamina.nombre !== lamina.lamina_id
            ? <Text style={styles.subtitle}>{lamina.nombre}</Text>
            : null}
          {firstCap && lastCap ? (
            <Text style={styles.dateRange}>
              {fmtDate(firstCap.timestamp)}  →  {fmtDate(lastCap.timestamp)}
            </Text>
          ) : (
            <Text style={styles.dateRange}>Sin capturas registradas</Text>
          )}
        </View>
      )}

      <View style={styles.card}>
        {!compact && <Text style={styles.cardTitle}>Resumen</Text>}
        <View style={styles.statsRow}>
          <StatCard value={captures.length} label="Capturas" />
          <View style={{ width: 8 }} />
          <StatCard value={`${fill.toFixed(1)}%`} label="Llenado" danger={fill >= 70} />
        </View>
        <FillBar percent={fill} />
        {lamina.should_change && (
          <View style={styles.alertBanner}>
            <Text style={styles.alertText}>⚠️ Lámina llena — se recomienda cambiarla</Text>
          </View>
        )}
      </View>

      {stats.genus.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Por género</Text>
          <GenusSection stats={stats} />
        </View>
      )}

      {stats.species.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Por especie</Text>
          {stats.species.map(([sp, n]) => {
            const color = GENUS_COLORS[sp.split('_')[0]] ?? '#718096';
            const pct   = stats.total > 0 ? (n / stats.total) * 100 : 0;
            return (
              <View key={sp} style={styles.speciesRow}>
                <View style={styles.speciesLeft}>
                  <View style={[styles.dot, { backgroundColor: color }]} />
                  <Text style={styles.speciesName} numberOfLines={1}>{sp.replace(/_/g, ' ')}</Text>
                </View>
                <View style={styles.speciesRight}>
                  <View style={styles.barTrack}>
                    <View style={[styles.barFill, { width: `${pct}%` as any, backgroundColor: color }]} />
                  </View>
                  <Text style={[styles.speciesCount, { color }]}>{n}</Text>
                </View>
              </View>
            );
          })}
        </View>
      )}

      {captures.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            Capturas recientes {captures.length > 10 ? `(${captures.length} total)` : ''}
          </Text>
          {captures.slice(0, 10).map((cap, i) => (
            <View key={cap.captura_id} style={[styles.capRow, i === 0 && styles.capRowFirst]}>
              <Text style={styles.capTs}>{fmtFull(cap.timestamp)}</Text>
              <View style={styles.capRight}>
                <Text style={styles.capNew}>{cap.new_count ?? 0} nuevos</Text>
                <Text style={styles.capTotal}>{(cap.detections ?? []).length} total</Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </>
  );
}

function GenusSection({ stats }: { stats: ReturnType<typeof buildStats> }) {
  return (
    <View style={styles.genusRow}>
      {stats.genus.map(([genus, n]) => {
        const color = GENUS_COLORS[genus] ?? '#718096';
        const pct   = stats.total > 0 ? ((n / stats.total) * 100).toFixed(0) : '0';
        return (
          <View key={genus} style={[styles.genusPill, { borderColor: color }]}>
            <View style={[styles.genusDot, { backgroundColor: color }]} />
            <Text style={styles.genusLabel}>{GENUS_LABELS[genus] ?? genus}</Text>
            <Text style={[styles.genusCount, { color }]}>{n}</Text>
            <Text style={styles.genusPct}>{pct}%</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container:        { flex: 1, backgroundColor: '#f0f4f8' },
  center:           { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content:          { padding: 14, paddingBottom: 40 },
  toggle:           { flexDirection: 'row', backgroundColor: '#e2e8f0', borderRadius: 10, padding: 3, marginBottom: 14 },
  toggleBtn:        { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  toggleActive:     { backgroundColor: 'white', shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4, elevation: 2 },
  toggleText:       { fontSize: 13, color: '#718096', fontWeight: '500' },
  toggleTextActive: { color: '#2d6a4f', fontWeight: '700' },
  card:             { backgroundColor: 'white', borderRadius: 14, padding: 16, marginBottom: 14, shadowColor: '#000', shadowOpacity: 0.07, shadowRadius: 6, elevation: 2 },
  cardTitle:        { fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.8, color: '#718096', fontWeight: '600', marginBottom: 12 },
  title:            { fontSize: 22, fontWeight: '700', color: '#1a202c' },
  subtitle:         { fontSize: 14, color: '#718096', marginTop: 2 },
  dateRange:        { fontSize: 12, color: '#a0aec0', marginTop: 6 },
  statsRow:         { flexDirection: 'row', marginBottom: 10 },
  alertBanner:      { backgroundColor: '#fff5f5', borderRadius: 8, padding: 10, marginTop: 10, borderWidth: 1, borderColor: '#fed7d7' },
  alertText:        { color: '#c53030', fontSize: 13 },
  laminaSection:    { marginBottom: 6 },
  laminaHeader:     { flexDirection: 'row', alignItems: 'center', backgroundColor: '#edf2f7', borderRadius: 12, padding: 14, marginBottom: 6 },
  laminaId:         { fontSize: 16, fontWeight: '700', color: '#1a202c' },
  laminaNombre:     { fontSize: 12, color: '#718096', marginTop: 1 },
  laminaDates:      { fontSize: 11, color: '#a0aec0', marginTop: 2 },
  statusPill:       { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  statusText:       { fontSize: 12, fontWeight: '600' },
  genusRow:         { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  genusPill:        { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7, gap: 6, minWidth: '45%', flex: 1 },
  genusDot:         { width: 9, height: 9, borderRadius: 5 },
  genusLabel:       { flex: 1, fontSize: 13, fontWeight: '600', color: '#1a202c' },
  genusCount:       { fontSize: 15, fontWeight: '700' },
  genusPct:         { fontSize: 11, color: '#718096' },
  speciesRow:       { flexDirection: 'row', alignItems: 'center', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: '#f7fafc' },
  speciesLeft:      { flexDirection: 'row', alignItems: 'center', width: 155 },
  dot:              { width: 9, height: 9, borderRadius: 5, marginRight: 8, flexShrink: 0 },
  speciesName:      { fontSize: 13, color: '#1a202c', textTransform: 'capitalize', flex: 1 },
  speciesRight:     { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  barTrack:         { flex: 1, height: 6, backgroundColor: '#e2e8f0', borderRadius: 3, overflow: 'hidden' },
  barFill:          { height: '100%', borderRadius: 3 },
  speciesCount:     { fontSize: 13, fontWeight: '700', minWidth: 24, textAlign: 'right' },
  capRow:           { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 9, borderTopWidth: 1, borderTopColor: '#f7fafc' },
  capRowFirst:      { borderTopWidth: 0 },
  capTs:            { fontSize: 13, color: '#4a5568', flex: 1 },
  capRight:         { alignItems: 'flex-end', gap: 2 },
  capNew:           { fontSize: 13, fontWeight: '600', color: '#2d6a4f' },
  capTotal:         { fontSize: 11, color: '#a0aec0' },
  exportBtn:        { backgroundColor: '#2d6a4f', borderRadius: 12, paddingVertical: 16, alignItems: 'center', marginTop: 4 },
  exportBtnDisabled:{ backgroundColor: '#a0aec0' },
  exportBtnText:    { color: 'white', fontSize: 16, fontWeight: '700' },
  exportingRow:     { flexDirection: 'row', gap: 10, alignItems: 'center' },
});
