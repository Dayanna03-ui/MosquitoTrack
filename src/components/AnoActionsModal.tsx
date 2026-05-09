import React from 'react';
import {
  View, Text, StyleSheet, Modal, ScrollView,
  TouchableOpacity, Pressable, Image, Linking,
} from 'react-native';

const mosquiteroImg = require('../images/mosquitero.png');
const repelenteImg  = require('../images/repelente.png');
const ropaImg       = require('../images/ropa.png');
const mallasImg     = require('../images/mallas en ventana.png');

const ACTIONS = [
  {
    emoji:    '🛏️',
    rank:     1,
    rankColor:'#c53030',
    title:    'MOSQUITERO TRATADO',
    subtitle: 'Úsalo mientras duermes',
    detail:   'Es la protección más efectiva durante la noche, que es cuando el Anopheles está activo. Asegúrate de que esté bien cerrado por los lados.',
    image:    mosquiteroImg,
  },
  {
    emoji:    '💧',
    rank:     2,
    rankColor:'#2b6cb0',
    title:    'REPELENTE',
    subtitle: 'Aplícalo al atardecer y durante la noche',
    detail:   'Aplica primero el protector solar y después el repelente. Nunca los mezcles en un solo producto. Vuelve a aplicar solo cuando empieces a notar picaduras de nuevo.',
    image:    repelenteImg,
  },
  {
    emoji:    '👕',
    rank:     3,
    rankColor:'#6b46c1',
    title:    'ROPA CUBIERTA',
    subtitle: 'Manga larga y pantalón largo entre las 18:00 y 06:00',
    detail:   'Prefiere colores claros y ropa holgada. La ropa apretada al cuerpo no protege igual — el mosquito puede picar a través de la tela.',
    image:    ropaImg,
  },
  {
    emoji:    '🪟',
    rank:     4,
    rankColor:'#2d6a4f',
    title:    'MALLAS EN VENTANAS',
    subtitle: 'Instálalas en ventanas y puertas',
    detail:   'Evita que los mosquitos entren en la noche. Si tienes aire acondicionado, mantén las ventanas cerradas mientras duermes.',
    image:    mallasImg,
  },
];

type Props = { visible: boolean; onClose: () => void };

export default function AnoActionsModal({ visible, onClose }: Props) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      {/* Backdrop absoluto + sheet como View simple para no bloquear scroll */}
      <View style={s.container}>
        <Pressable style={s.backdrop} onPress={onClose} />
        <View style={s.sheet}>
          <View style={s.handle} />
          <Text style={s.title}>🛡️ Qué hacer</Text>
          <Text style={s.subtitle}>Acciones ordenadas de mayor a menor efectividad</Text>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={s.scroll}
            bounces
          >
            {ACTIONS.map((a) => (
              <View key={a.rank} style={s.actionCard}>
                <View style={s.actionTop}>
                  <View style={[s.rankBadge, { backgroundColor: a.rankColor }]}>
                    <Text style={s.rankText}>#{a.rank}</Text>
                  </View>
                  <View style={s.iconBox}>
                    <Text style={s.actionEmoji}>{a.emoji}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.actionTitle}>{a.title}</Text>
                    <Text style={s.actionSub}>{a.subtitle}</Text>
                  </View>
                </View>
                <Text style={s.actionDetail}>{a.detail}</Text>
                <Image source={a.image} style={s.actionImg} resizeMode="contain" />
              </View>
            ))}

            {/* Sin evidencia */}
            <View style={s.noCard}>
              <Text style={s.noTitle}>❌ Estas cosas NO funcionan:</Text>
              <Text style={s.noBullet}>• Aceites esenciales puros (citronela, lavanda)</Text>
              <Text style={s.noBullet}>• Pulseras o parches repelentes</Text>
              <Text style={s.noBullet}>• Espirales o vaporizadores como única protección</Text>
            </View>

            {/* Para mayor información */}
            <Text style={s.linksTitle}>PARA MAYOR INFORMACIÓN</Text>
            <View style={s.linksCard}>
              <LinkRow label="Cochrane Review — mosquiteros con insecticida" url="https://pmc.ncbi.nlm.nih.gov/articles/PMC9562956/" />
              <LinkRow label="NPIC — Guía de repelentes"                     url="https://npic.orst.edu/factsheets/repellents.html" />
              <LinkRow label="CDC Yellow Book — mosquitos y artrópodos"       url="https://www.cdc.gov/yellow-book/hcp/environmental-hazards-risks/mosquitoes-ticks-and-other-arthropods.html" />
              <LinkRow label="Medidas de mallas en ventanas"                  url="https://www.ifsqn.com/forum/index.php/topic/36283-what-is-the-diameter-for-holes-in-window-screens/" last />
            </View>

          </ScrollView>

          <TouchableOpacity style={s.closeBtn} onPress={onClose}>
            <Text style={s.closeBtnText}>Cerrar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, justifyContent: 'flex-end' },
  backdrop:  { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.55)' },
  sheet:     { backgroundColor: 'white', borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8, maxHeight: '90%' },
  handle:    { width: 40, height: 4, backgroundColor: '#e2e8f0', borderRadius: 2, alignSelf: 'center', marginBottom: 14 },
  scroll:    { paddingBottom: 16 },
  title:     { fontSize: 18, fontWeight: '800', color: '#1a202c', marginBottom: 2 },
  subtitle:  { fontSize: 12, color: '#718096', marginBottom: 4 },

  actionCard:  { backgroundColor: '#f7fafc', borderRadius: 14, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#e2e8f0', marginTop: 10 },
  actionTop:   { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  rankBadge:   { width: 30, height: 30, borderRadius: 8, justifyContent: 'center', alignItems: 'center', flexShrink: 0 },
  rankText:    { color: 'white', fontWeight: '800', fontSize: 13 },
  iconBox:     { width: 46, height: 46, backgroundColor: 'white', borderRadius: 12, justifyContent: 'center', alignItems: 'center', flexShrink: 0, borderWidth: 1, borderColor: '#e2e8f0' },
  actionEmoji: { fontSize: 26 },
  actionTitle: { fontSize: 13, fontWeight: '800', color: '#1a202c' },
  actionSub:   { fontSize: 12, color: '#4a5568', marginTop: 2, lineHeight: 16 },
  actionDetail:{ fontSize: 13, color: '#4a5568', lineHeight: 19, marginBottom: 10 },
  actionImg:   { width: '100%', height: 160, borderRadius: 10 },

  noCard:   { backgroundColor: '#fff5f5', borderRadius: 12, padding: 14, marginBottom: 4, borderWidth: 1, borderColor: '#fed7d7' },
  noTitle:  { fontSize: 13, fontWeight: '700', color: '#c53030', marginBottom: 8 },
  noBullet: { fontSize: 13, color: '#718096', marginBottom: 4, lineHeight: 18 },

  linksTitle:  { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, color: '#718096', marginTop: 22, marginBottom: 10, textTransform: 'uppercase' },
  linksCard:   { backgroundColor: '#f7fafc', borderRadius: 12, paddingHorizontal: 14, marginBottom: 10, borderWidth: 1, borderColor: '#e2e8f0' },

  closeBtn:    { marginTop: 12, backgroundColor: '#edf2f7', borderRadius: 12, padding: 14, alignItems: 'center', marginBottom: 8 },
  closeBtnText:{ fontWeight: '700', color: '#4a5568', fontSize: 15 },
});

function LinkRow({ label, url, last }: { label: string; url: string; last?: boolean }) {
  return (
    <TouchableOpacity
      style={[lr.row, !last && lr.border]}
      onPress={() => Linking.openURL(url)}
      activeOpacity={0.6}
    >
      <Text style={lr.label}>{label}</Text>
      <Text style={lr.arrow}>↗</Text>
    </TouchableOpacity>
  );
}
const lr = StyleSheet.create({
  row:    { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, gap: 8 },
  border: { borderBottomWidth: 1, borderBottomColor: '#f0f4f8' },
  label:  { flex: 1, fontSize: 13, color: '#2b6cb0', lineHeight: 18 },
  arrow:  { fontSize: 14, color: '#2b6cb0', fontWeight: '700' },
});
