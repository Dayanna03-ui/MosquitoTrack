import React from 'react';
import {
  View, Text, StyleSheet, Modal, TouchableOpacity,
  TouchableWithoutFeedback, Alert,
} from 'react-native';
import { Lamina } from '../api/client';

type Props = {
  open:                boolean;
  onClose:             () => void;
  activeLamina:        Lamina | null;
  onOpenHistory:       () => void;
  onOpenReport:        () => void;
  onStartChangeLamina: () => void;
  onRestoreLamina:     () => void;
};

export default function AppDrawer({
  open, onClose, activeLamina,
  onOpenHistory, onOpenReport, onStartChangeLamina, onRestoreLamina,
}: Props) {
  const close = () => onClose();

  if (!open) return null;

  return (
    <Modal visible={open} transparent animationType="none" onRequestClose={close}>
      <TouchableWithoutFeedback onPress={close}>
        <View style={styles.backdrop} />
      </TouchableWithoutFeedback>

      <View style={styles.drawer}>
        <View style={styles.drawerHeader}>
          <Text style={styles.drawerTitle}>Menú</Text>
          <TouchableOpacity onPress={close} style={styles.closeBtn}>
            <Text style={styles.closeBtnText}>✕</Text>
          </TouchableOpacity>
        </View>

        {activeLamina && (
          <View style={styles.activeBadge}>
            <Text style={styles.activeBadgeLabel}>Lámina activa</Text>
            <Text style={styles.activeBadgeId}>{activeLamina.lamina_id}</Text>
            {activeLamina.nombre ? (
              <Text style={styles.activeBadgeName}>{activeLamina.nombre}</Text>
            ) : null}
          </View>
        )}

        <MenuItem icon="📋" label="Historial"
          onPress={onOpenHistory}
          disabled={!activeLamina} />
        <MenuItem icon="📄" label="Exportar reporte PDF"
          onPress={onOpenReport}
          disabled={!activeLamina} />

        <Divider />

        <MenuItem
          icon="🔄"
          label="Cambiar lámina"
          sublabel="Pausa el sistema hasta confirmar"
          onPress={() => {
            if (!activeLamina) {
              Alert.alert('Sin lámina activa', 'No hay lámina cargada aún.');
              return;
            }
            onStartChangeLamina();
          }}
          danger
          disabled={!activeLamina}
        />

        {activeLamina?.previous_lamina_id ? (
          <MenuItem
            icon="↩️"
            label="Restaurar lámina anterior"
            sublabel={`Volver a ${activeLamina.previous_lamina_id}`}
            onPress={() => { onClose(); onRestoreLamina(); }}
          />
        ) : null}

        <Divider />

        <MenuItem icon="ℹ️" label="Acerca de"
          onPress={() => Alert.alert(
            'MosquitoTrack',
            'Sistema de monitoreo de mosquitos\nTesis: Dayanna\nVersión 1.0'
          )}
        />
      </View>
    </Modal>
  );
}

function MenuItem({
  icon, label, sublabel, onPress, danger, disabled,
}: {
  icon: string; label: string; sublabel?: string;
  onPress: () => void; danger?: boolean; disabled?: boolean;
}) {
  return (
    <TouchableOpacity
      style={[styles.menuItem, disabled && styles.menuItemDisabled]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
    >
      <Text style={styles.menuItemIcon}>{icon}</Text>
      <View style={{ flex: 1 }}>
        <Text style={[styles.menuItemLabel, danger && styles.menuItemDanger, disabled && styles.menuItemDisabledText]}>
          {label}
        </Text>
        {sublabel ? <Text style={styles.menuItemSub}>{sublabel}</Text> : null}
      </View>
      <Text style={styles.menuItemArrow}>›</Text>
    </TouchableOpacity>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  backdrop:             { position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.45)' } as any,
  drawer:               { position: 'absolute', top: 0, right: 0, bottom: 0, width: '78%', maxWidth: 320, backgroundColor: 'white', shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 12, elevation: 10 },
  drawerHeader:         { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 52, paddingBottom: 16, backgroundColor: '#2d6a4f' },
  drawerTitle:          { color: 'white', fontSize: 18, fontWeight: '700' },
  closeBtn:             { padding: 4 },
  closeBtnText:         { color: 'white', fontSize: 18 },
  activeBadge:          { backgroundColor: '#f0faf4', margin: 14, borderRadius: 10, padding: 12, borderLeftWidth: 3, borderLeftColor: '#2d6a4f' },
  activeBadgeLabel:     { fontSize: 10, color: '#718096', textTransform: 'uppercase', letterSpacing: 0.6 },
  activeBadgeId:        { fontSize: 16, fontWeight: '700', color: '#1a202c', marginTop: 2 },
  activeBadgeName:      { fontSize: 12, color: '#718096', marginTop: 1 },
  menuItem:             { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, gap: 12 },
  menuItemDisabled:     { opacity: 0.4 },
  menuItemIcon:         { fontSize: 20, width: 28 },
  menuItemLabel:        { fontSize: 15, color: '#1a202c', fontWeight: '500' },
  menuItemDanger:       { color: '#c53030' },
  menuItemDisabledText: { color: '#a0aec0' },
  menuItemSub:          { fontSize: 11, color: '#a0aec0', marginTop: 1 },
  menuItemArrow:        { fontSize: 18, color: '#cbd5e0' },
  divider:              { height: 1, backgroundColor: '#f0f4f8', marginVertical: 4 },
});
