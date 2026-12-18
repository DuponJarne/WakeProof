import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { BarcodeScanningResult, CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { BarcodeMissionConfig } from '../../types/alarm';
import { COLORS } from '../../theme/colors';

interface Props {
  config: BarcodeMissionConfig;
  onActivity: () => void;
  onComplete: () => void;
}

export const BarcodeMission: React.FC<Props> = ({ config, onActivity, onComplete }) => {
  const [permission, requestPermission] = useCameraPermissions();
  const [status, setStatus] = useState<'scanning' | 'wrong' | 'matched'>('scanning');
  const [lastScanned, setLastScanned] = useState<string | null>(null);
  const completedRef = useRef(false);
  const cooldownRef = useRef(0);

  const hasExpected = Boolean(config.expectedCode && config.expectedCode.trim().length > 0);

  const handleBarcodeScanned = (result: BarcodeScanningResult) => {
    if (completedRef.current) return;
    const now = Date.now();
    if (now - cooldownRef.current < 900) return;
    cooldownRef.current = now;

    onActivity();
    const scanned = (result.data || '').trim();
    setLastScanned(scanned);

    if (!hasExpected || scanned === config.expectedCode.trim()) {
      completedRef.current = true;
      setStatus('matched');
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setTimeout(() => onComplete(), 400);
    } else {
      setStatus('wrong');
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  if (Platform.OS === 'web') {
    return (
      <View style={styles.centerBox}>
        <Ionicons name="barcode-outline" size={56} color={COLORS.success} />
        <Text style={styles.title}>Scan: {config.itemLabel || 'Barcode / QR'}</Text>
        <Text style={styles.subText}>
          Expected code: {config.expectedCode || '(any code)'}
        </Text>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => {
            onActivity();
            onComplete();
          }}
        >
          <Text style={styles.primaryBtnText}>Simulate Barcode Scan (Web Preview)</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!permission) {
    return (
      <View style={styles.centerBox}>
        <ActivityIndicator color={COLORS.success} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.centerBox}>
        <Ionicons name="barcode-outline" size={52} color={COLORS.success} />
        <Text style={styles.title}>Camera access required</Text>
        <Text style={styles.subText}>
          Allow camera access to scan the barcode on "{config.itemLabel}".
        </Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={requestPermission}>
          <Text style={styles.primaryBtnText}>Allow Camera</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.targetTitle}>
        🔍 Scan: {config.itemLabel || 'Registered Barcode / QR'}
      </Text>
      {hasExpected && (
        <Text style={styles.expectedSub}>Code: ••••{config.expectedCode.slice(-4)}</Text>
      )}

      <View style={styles.cameraWrap}>
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          barcodeScannerSettings={{
            barcodeTypes: ['qr', 'ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39'],
          }}
          onBarcodeScanned={handleBarcodeScanned}
        />
        <View style={styles.overlay}>
          <View
            style={[
              styles.scanFrame,
              status === 'wrong' && { borderColor: COLORS.danger },
              status === 'matched' && { borderColor: COLORS.success },
            ]}
          />
        </View>
      </View>

      {status === 'wrong' && (
        <View style={styles.wrongBox}>
          <Text style={styles.wrongText}>
            ❌ Wrong code ({lastScanned}). Find "{config.itemLabel}"!
          </Text>
        </View>
      )}
      {status === 'matched' && (
        <View style={styles.okBox}>
          <Text style={styles.wrongText}>✅ Barcode matched! Great job!</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    paddingHorizontal: 16,
    gap: 10,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 14,
  },
  title: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  subText: {
    color: COLORS.textSecondary,
    textAlign: 'center',
    fontSize: 14,
  },
  targetTitle: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  expectedSub: {
    color: COLORS.textSecondary,
    textAlign: 'center',
    fontSize: 13,
  },
  cameraWrap: {
    flex: 1,
    minHeight: 300,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: '#000',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanFrame: {
    width: 230,
    height: 150,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: COLORS.success,
    backgroundColor: 'rgba(34, 197, 94, 0.08)',
  },
  wrongBox: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(239, 68, 68, 0.28)',
    marginBottom: 8,
  },
  okBox: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(34, 197, 94, 0.28)',
    marginBottom: 8,
  },
  wrongText: {
    color: COLORS.white,
    textAlign: 'center',
    fontWeight: '700',
    fontSize: 14,
  },
  primaryBtn: {
    backgroundColor: COLORS.success,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 14,
  },
  primaryBtnText: {
    color: COLORS.white,
    fontWeight: '800',
  },
});
