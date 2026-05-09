import React from 'react';
import {
  View, Text, StyleSheet, Modal, ScrollView,
  TouchableOpacity, Pressable, Image, Linking,
} from 'react-native';

const anophelesImg = require('../images/anopheles.png');

const TRAITS = [
  {
    icon: '📐',
    num: 1,
    name: 'POSTURA DE REPOSO',
    desc: 'Abdomen elevado ~35–45° respecto a la superficie al descansar. Esta postura angulada, con el cuerpo en diagonal, es una característica única e inmediata de reconocer.',
    certainty: 'CERTEZA ALTA',
  },
  {
    icon: '🪶',
    num: 2,
    name: 'PATRÓN DE ALAS',
    desc: 'Manchas blancas y negras alternadas en las venas del ala. Culex tiene escamas uniformes; Aedes no tiene manchas alares.',
    certainty: 'CERTEZA ALTA',
  },
  {
    icon: '🔬',
    num: 3,
    name: 'PALPOS DE LA HEMBRA',
    desc: 'Palpos tan largos como la trompa. En Culex y Aedes los palpos miden solo una cuarta parte de la trompa. Solo la hembra pica.',
    certainty: 'CERTEZA ALTA',
  },
];

type Props = { visible: boolean; onClose: () => void };

export default function AnoLearnModal({ visible, onClose }: Props) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      {/* Estructura: backdrop absoluto + sheet como View simple (no Pressable) para no bloquear scroll */}
      <View style={s.container}>
        <Pressable style={[s.backdrop]} onPress={onClose} />
        <View style={s.sheet}>
          <View style={s.handle} />
          <Text style={s.title}>🦟 Cómo identificarlo</Text>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={s.scroll}
            bounces
          >
            {/* Foto real del mosquito */}
            <Image source={anophelesImg} style={s.photo} resizeMode="cover" />
            <Text style={s.photoCaption}>Anopheles sp. · Solo la hembra pica · Tamaño real: 3–6 mm</Text>

            {/* 3 rasgos */}
            <SectionLabel text="RASGOS DIAGNÓSTICOS" />
            <Text style={s.diagNote}>
              Dos de tres rasgos en concordancia es suficiente para identificarlo en campo.
            </Text>
            {TRAITS.map((t) => (
              <View key={t.num} style={s.traitCard}>
                <View style={s.traitTop}>
                  <View style={s.numBadge}><Text style={s.numText}>{t.num}</Text></View>
                  <Text style={s.traitIcon}>{t.icon}</Text>
                  <Text style={s.traitName}>{t.name}</Text>
                  <View style={s.certBadge}><Text style={s.certText}>✓ {t.certainty}</Text></View>
                </View>
                <Text style={s.traitDesc}>{t.desc}</Text>
              </View>
            ))}

            {/* Dónde vive */}
            <SectionLabel text="DÓNDE SE REPRODUCE" />
            <View style={s.habitatCard}>
              <HabitatRow icon="🌿" text="Márgenes de ríos y cuerpos de agua naturales con plantas" />
              <HabitatRow icon="💧" text="Agua limpia y somera · temperatura 20–33 °C" />
              <HabitatRow icon="🌱" text="Charcos y pozas con algas" />
            </View>

            <View style={s.cycleCard}>
              <Text style={s.cycleTitle}>⏱ Ciclo larval completo</Text>
              <Text style={s.cycleText}>Huevo → Larva → Pupa → Adulto</Text>
              <Text style={s.cycleSub}>Clima tropical: 7–14 días · Climas fríos: hasta 20 días</Text>
            </View>

            <View style={s.noCard}>
              <Text style={s.noTitle}>❌ NO son sus criaderos:</Text>
              <Text style={s.noBullet}>• Floreros y recipientes pequeños</Text>
              <Text style={s.noBullet}>• Llantas abandonadas</Text>
              <Text style={s.noBullet}>• Contenedores domésticos pequeños</Text>
            </View>

            {/* Horarios */}
            <SectionLabel text="HORARIOS DE PICADURA" />
            <View style={s.timeCard}>
              <View style={s.timeRow}>
                <TimeBadge label="18:00" />
                <View style={s.timeLine} />
                <TimeBadge label="19–22 h" peak />
                <View style={s.timeLine} />
                <TimeBadge label="06:00" />
              </View>
              <Text style={s.timePeakNote}>↑  Pico máximo: 19:00–22:00</Text>
              <Text style={s.timeNote}>
                Actividad diurna prácticamente nula. A diferencia del Aedes que pica de día, el Anopheles es estrictamente nocturno.
              </Text>
            </View>

            {/* Para mayor información */}
            <SectionLabel text="PARA MAYOR INFORMACIÓN" />
            <View style={s.linksCard}>
              <LinkRow label="CDC DPDx — Malaria"                url="https://www.cdc.gov/dpdx/malaria/index.html" />
              <LinkRow label="Parasites & Vectors — Sallum et al. 2020" url="https://link.springer.com/article/10.1186/s13071-020-04301-0" />
              <LinkRow label="MosquiTalk — Anopheles"            url="https://mosquitalk.com/anopheles-mosquito/" />
              <LinkRow label="Malaria Journal — Stewart Ibarra et al. 2017" url="https://link.springer.com/article/10.1186/s12936-017-2121-4" last />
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

function HabitatRow({ icon, text }: { icon: string; text: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8, alignItems: 'flex-start' }}>
      <Text style={{ fontSize: 16 }}>{icon}</Text>
      <Text style={{ fontSize: 13, color: '#1a202c', flex: 1, lineHeight: 19 }}>{text}</Text>
    </View>
  );
}

function LinkRow({ label, url, last }: { label: string; url: string; last?: boolean }) {
  return (
    <TouchableOpacity
      style={[s_lr.row, !last && s_lr.border]}
      onPress={() => Linking.openURL(url)}
      activeOpacity={0.6}
    >
      <Text style={s_lr.label}>{label}</Text>
      <Text style={s_lr.arrow}>↗</Text>
    </TouchableOpacity>
  );
}
const s_lr = StyleSheet.create({
  row:    { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, gap: 8 },
  border: { borderBottomWidth: 1, borderBottomColor: '#f0f4f8' },
  label:  { flex: 1, fontSize: 13, color: '#2b6cb0', lineHeight: 18 },
  arrow:  { fontSize: 14, color: '#2b6cb0', fontWeight: '700' },
});

function SectionLabel({ text }: { text: string }) {
  return (
    <Text style={{
      fontSize: 11, fontWeight: '700', letterSpacing: 0.8, color: '#718096',
      marginTop: 22, marginBottom: 10, textTransform: 'uppercase',
    }}>{text}</Text>
  );
}

function TimeBadge({ label, peak }: { label: string; peak?: boolean }) {
  return (
    <View style={[styles_tb.badge, peak && styles_tb.peak]}>
      <Text style={styles_tb.text}>{label}</Text>
    </View>
  );
}
const styles_tb = StyleSheet.create({
  badge: { backgroundColor: '#2d6a4f', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8 },
  peak:  { backgroundColor: '#c53030', paddingHorizontal: 10, paddingVertical: 7 },
  text:  { color: 'white', fontWeight: '800', fontSize: 12 },
});

const s = StyleSheet.create({
  container: { flex: 1, justifyContent: 'flex-end' },
  backdrop:  { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.55)' },
  sheet:     { backgroundColor: 'white', borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8, maxHeight: '90%' },
  handle:    { width: 40, height: 4, backgroundColor: '#e2e8f0', borderRadius: 2, alignSelf: 'center', marginBottom: 14 },
  scroll:    { paddingBottom: 16 },
  title:     { fontSize: 18, fontWeight: '800', color: '#1a202c', marginBottom: 12 },

  photo:        { width: '100%', height: 200, borderRadius: 12, backgroundColor: '#f0f4f8' },
  photoCaption: { fontSize: 11, color: '#a0aec0', fontStyle: 'italic', textAlign: 'center', marginTop: 6 },

  diagNote:  { fontSize: 12, color: '#718096', fontStyle: 'italic', marginBottom: 10, lineHeight: 17 },

  traitCard:  { backgroundColor: '#f7fafc', borderRadius: 12, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#e2e8f0' },
  traitTop:   { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' },
  numBadge:   { width: 24, height: 24, borderRadius: 12, backgroundColor: '#2d6a4f', justifyContent: 'center', alignItems: 'center', flexShrink: 0 },
  numText:    { color: 'white', fontSize: 12, fontWeight: '800' },
  traitIcon:  { fontSize: 18 },
  traitName:  { fontSize: 13, fontWeight: '800', color: '#1a202c', flex: 1 },
  certBadge:  { backgroundColor: '#e6f4ea', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  certText:   { fontSize: 11, fontWeight: '700', color: '#2d6a4f' },
  traitDesc:  { fontSize: 13, color: '#4a5568', lineHeight: 19 },

  habitatCard:{ backgroundColor: '#f0fff4', borderRadius: 12, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#c6f6d5' },
  cycleCard:  { backgroundColor: '#ebf8ff', borderRadius: 12, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#bee3f8' },
  cycleTitle: { fontSize: 13, fontWeight: '700', color: '#2b6cb0', marginBottom: 4 },
  cycleText:  { fontSize: 13, color: '#1a202c', lineHeight: 19 },
  cycleSub:   { fontSize: 12, color: '#4a5568', marginTop: 4, fontStyle: 'italic' },
  noCard:     { backgroundColor: '#fff5f5', borderRadius: 12, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#fed7d7' },
  noTitle:    { fontSize: 13, fontWeight: '700', color: '#c53030', marginBottom: 6 },
  noBullet:   { fontSize: 13, color: '#718096', marginBottom: 3, lineHeight: 18 },

  timeCard:     { backgroundColor: '#fffbeb', borderRadius: 12, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#fbd38d' },
  timeRow:      { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  timeLine:     { flex: 1, height: 2, backgroundColor: '#e2e8f0' },
  timePeakNote: { fontSize: 12, color: '#c53030', fontWeight: '700', marginBottom: 6 },
  timeNote:     { fontSize: 12, color: '#4a5568', lineHeight: 18 },

  linksCard:   { backgroundColor: '#f7fafc', borderRadius: 12, paddingHorizontal: 14, marginBottom: 10, borderWidth: 1, borderColor: '#e2e8f0' },

  closeBtn:    { marginTop: 12, backgroundColor: '#edf2f7', borderRadius: 12, padding: 14, alignItems: 'center', marginBottom: 8 },
  closeBtnText:{ fontWeight: '700', color: '#4a5568', fontSize: 15 },
});
