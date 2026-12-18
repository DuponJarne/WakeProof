import React from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { AppSettings, CustomSoundItem } from '../types/alarm';
import { COLORS } from '../theme/colors';
import { makeId } from '../utils/defaults';
import { previewSound } from '../services/alarmAudio';

interface Props {
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
}

export const SettingsTab: React.FC<Props> = ({ settings, onUpdateSettings }) => {
  const handleImportAudio = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'audio/*',
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      const item: CustomSoundItem = {
        id: makeId('sound'),
        name: asset.name || 'Custom Sound',
        uri: asset.uri,
        addedAt: Date.now(),
      };
      onUpdateSettings({
        ...settings,
        customSounds: [item, ...settings.customSounds],
      });
    } catch {
      Alert.alert('Error', 'Could not import audio file.');
    }
  };

  const handleDeleteSound = (id: string) => {
    onUpdateSettings({
      ...settings,
      customSounds: settings.customSounds.filter((s) => s.id !== id),
    });
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      {/* Streak card */}
      <View style={styles.streakCard}>
        <Ionicons name="flame" size={34} color={COLORS.secondary} />
        <View style={{ flex: 1 }}>
          <Text style={styles.streakNum}>
            {settings.wakeStreak} {settings.wakeStreak === 1 ? 'day' : 'days'} in a row
          </Text>
          <Text style={styles.streakSub}>Your current WakeProof wake-up streak</Text>
        </View>
      </View>

      {/* Global Anti-Cheat Lock */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>🔒 Prevent Last-Minute Edits (Global)</Text>
        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>Lock all upcoming alarms automatically</Text>
            <Text style={styles.rowSub}>
              Prevents you from turning off alarms or lowering difficulty right before they ring.
            </Text>
          </View>
          <Switch
            value={settings.globalPreventLastMinuteEdits}
            onValueChange={(globalPreventLastMinuteEdits) =>
              onUpdateSettings({ ...settings, globalPreventLastMinuteEdits })
            }
            trackColor={{ false: '#334155', true: COLORS.warning }}
          />
        </View>

        {settings.globalPreventLastMinuteEdits && (
          <View style={styles.subBox}>
            <Text style={styles.rowLabel}>Lock window before alarm time:</Text>
            <View style={styles.chipRow}>
              {[15, 30, 45, 60, 120].map((mins) => (
                <TouchableOpacity
                  key={mins}
                  style={[
                    styles.chip,
                    settings.defaultLockWindowMinutes === mins && {
                      backgroundColor: COLORS.warning,
                      borderColor: COLORS.warning,
                    },
                  ]}
                  onPress={() =>
                    onUpdateSettings({ ...settings, defaultLockWindowMinutes: mins })
                  }
                >
                  <Text style={styles.chipText}>{mins} min</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}
      </View>

      {/* Custom Audio Library */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>🎵 Custom Audio Files</Text>
        <Text style={styles.rowSub}>
          Import MP3, M4A, or WAV files from your iPhone to use as alarm tones.
        </Text>
        <TouchableOpacity style={styles.importBtn} onPress={handleImportAudio}>
          <Ionicons name="cloud-upload-outline" size={18} color={COLORS.white} />
          <Text style={styles.importBtnText}>Import Audio File</Text>
        </TouchableOpacity>

        {settings.customSounds.length === 0 ? (
          <Text style={styles.emptyText}>No custom audio files imported yet.</Text>
        ) : (
          settings.customSounds.map((s) => (
            <View key={s.id} style={styles.soundRow}>
              <Text style={styles.soundName} numberOfLines={1}>
                {s.name}
              </Text>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <TouchableOpacity onPress={() => void previewSound(s.id, s.uri)}>
                  <Ionicons name="play-circle" size={24} color={COLORS.primary} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleDeleteSound(s.id)}>
                  <Ionicons name="trash-outline" size={22} color={COLORS.danger} />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </View>

      {/* iPhone Tips */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>📱 Tips for Reliable iPhone Alarms</Text>
        <Text style={styles.tipText}>
          • Keep Notifications enabled for WakeProof in iOS Settings.
        </Text>
        <Text style={styles.tipText}>
          • Avoid force-quitting WakeProof before sleep for best Extra Loud & Volume Ramp
          performance.
        </Text>
        <Text style={styles.tipText}>
          • Enable Sideloadly Wi-Fi Refresh on your Windows PC so your free Apple ID signature
          auto-renews every 7 days.
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 16,
    paddingBottom: 110,
  },
  streakCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  streakNum: {
    color: COLORS.white,
    fontSize: 22,
    fontWeight: '900',
  },
  streakSub: {
    color: COLORS.textSecondary,
    fontSize: 13,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    gap: 12,
  },
  sectionTitle: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '800',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowTitle: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 14,
  },
  rowSub: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
    lineHeight: 17,
  },
  rowLabel: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  subBox: {
    backgroundColor: COLORS.bgElevated,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  chipText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 12,
  },
  importBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.accentBlue,
    paddingVertical: 12,
    borderRadius: 12,
  },
  importBtnText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 14,
  },
  emptyText: {
    color: COLORS.textMuted,
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: 6,
  },
  soundRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.bgElevated,
    padding: 12,
    borderRadius: 12,
    gap: 10,
  },
  soundName: {
    color: COLORS.white,
    fontWeight: '700',
    flex: 1,
  },
  tipText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
});
