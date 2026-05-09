import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { AnophelesAlert } from '../api/client';
import AnoLearnModal   from './AnoLearnModal';
import AnoActionsModal from './AnoActionsModal';

type Props = {
  alert:             AnophelesAlert;
  laminaName?:       string;
  captureTimestamp?: string;
  onDismiss?:        () => void;
};

function timeAgo(ts?: string): string {
  if (!ts) return '';
  const diff = (Date.now() - new Date(ts).getTime()) / 1000;
  if (diff < 60)    return 'Hace un momento';
  if (diff < 3600)  return `Hace ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `Hace ${Math.floor(diff / 3600)} h`;
  return `Hace ${Math.floor(diff / 86400)} días`;
}

export default function AnophelesBanner({ alert, laminaName, captureTimestamp, onDismiss }: Props) {
  const [learnOpen,   setLearnOpen]   = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);

  if (!alert) return null;

  const confirmed = alert.level === 'confirmed';
  const badge     = confirmed ? 'CONFIRMADO' : 'POSIBLE';
  const badgeBg   = confirmed ? '#e53e3e' : '#d69e2e';
  const headerBg  = confirmed ? '#c53030' : '#92400e';

  return (
    <>
      <View style={s.card}>

        {/* ── Header ── */}
        <View style={[s.header, { backgroundColor: headerBg }]}>
          <Text style={s.headerTitle}>🦟  ANOPHELES DETECTADO</Text>
          <View style={[s.badge, { backgroundColor: badgeBg }]}>
            <Text style={s.badgeText}>{badge}</Text>
          </View>
          {onDismiss && (
            <TouchableOpacity onPress={onDismiss} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Text style={s.headerClose}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* ── Body ── */}
        <View style={s.body}>

          {/* Zona + tiempo */}
          {(laminaName || captureTimestamp) && (
            <View style={s.metaRow}>
              {laminaName       && <Text style={s.metaItem}>📍 {laminaName}</Text>}
              {captureTimestamp && <Text style={s.metaItem}>🕐 {timeAgo(captureTimestamp)}</Text>}
            </View>
          )}

          {/* Info clave */}
          <Text style={s.infoTitle}>ℹ️  INFORMACIÓN CLAVE:</Text>
          <Text style={s.aguasText}>
            Se reproduce en <Text style={s.aguasBold}>AGUAS LIMPIAS</Text>
          </Text>

          {/* Horario activo */}
          <Text style={s.activoText}>
            <Text style={s.activoLabel}>⚠️  ACTIVO: </Text>
            <Text style={s.activoHours}>18:00 – 06:00</Text>
            <Text style={s.activoMuted}>  (pico 19:00–22:00)</Text>
          </Text>

          {/* Estado Ecuador */}
          <Text style={s.ecuadorText}>
            Sin transmisión activa en Quevedo, Ecuador
          </Text>

        </View>

        {/* ── Botones de acción ── */}
        <View style={s.actions}>
          <TouchableOpacity style={s.btnLearn} onPress={() => setLearnOpen(true)} activeOpacity={0.75}>
            <Text style={s.btnLearnText}>🔍 Aprende más</Text>
          </TouchableOpacity>
          <View style={s.actionDivider} />
          <TouchableOpacity style={s.btnActions} onPress={() => setActionsOpen(true)} activeOpacity={0.75}>
            <Text style={s.btnActionsText}>🛡️ Qué hacer</Text>
          </TouchableOpacity>
        </View>

      </View>

      <AnoLearnModal   visible={learnOpen}   onClose={() => setLearnOpen(false)} />
      <AnoActionsModal visible={actionsOpen} onClose={() => setActionsOpen(false)} />
    </>
  );
}

const s = StyleSheet.create({
  card:       { marginHorizontal: 14, marginBottom: 14, borderRadius: 16, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.14, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 5 },

  header:     { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 13, gap: 8 },
  headerTitle:{ color: 'white', fontWeight: '800', fontSize: 15, flex: 1, letterSpacing: 0.3 },
  badge:      { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText:  { color: 'white', fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
  headerClose:{ color: 'rgba(255,255,255,0.75)', fontSize: 18, fontWeight: '600', paddingLeft: 6 },

  body:       { backgroundColor: 'white', paddingHorizontal: 14, paddingTop: 13, paddingBottom: 14, gap: 8 },

  metaRow:    { flexDirection: 'row', gap: 18, flexWrap: 'wrap' },
  metaItem:   { fontSize: 13, color: '#4a5568' },

  infoTitle:  { fontSize: 12, fontWeight: '700', color: '#718096', letterSpacing: 0.4 },
  aguasText:  { fontSize: 14, color: '#1a202c', lineHeight: 20 },
  aguasBold:  { fontWeight: '800', color: '#276749' },

  activoText:  { fontSize: 13, lineHeight: 20 },
  activoLabel: { fontWeight: '700', color: '#c53030' },
  activoHours: { fontWeight: '800', color: '#1a202c', fontSize: 14 },
  activoMuted: { color: '#718096' },

  ecuadorText:{ fontSize: 13, color: '#718096', fontStyle: 'italic' },

  actions:       { flexDirection: 'row', backgroundColor: '#f7fafc', borderTopWidth: 1, borderTopColor: '#e2e8f0' },
  btnLearn:      { flex: 1, paddingVertical: 14, alignItems: 'center' },
  btnLearnText:  { fontSize: 14, fontWeight: '700', color: '#2d6a4f' },
  actionDivider: { width: 1, backgroundColor: '#e2e8f0' },
  btnActions:    { flex: 1, paddingVertical: 14, alignItems: 'center' },
  btnActionsText:{ fontSize: 14, fontWeight: '700', color: '#c53030' },
});
