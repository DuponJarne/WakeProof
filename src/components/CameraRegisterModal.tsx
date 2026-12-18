import React, { useRef, useState } from 'react';
import {
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { BarcodeScanningResult, CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { computePhotoSignatureFromBase64 } from '../utils/photoMatcher';
import { COLORS } from '../theme/colors';

interface PhotoResult {
  uri: string;
  signature: number[];
  label: string;
}

interface BarcodeResult {
  code: string;
  format?: string;
  label: string;
}

interface Props {
  visible: boolean;
  mode: 'photo' | 'barcode';
  initialLabel?: string;
  onClose: () => void;
  onSavePhoto?: (res: PhotoResult) => void;
  onSaveBarcode?: (res: BarcodeResult) => void;
}

export const CameraRegisterModal: React.FC<Props> = ({
  visible,
  mode,
  initialLabel = '',
  onClose,
  onSavePhoto,
  onSaveBarcode,
}) => {
  const [permission, requestPermission] = useCameraPermissions();
  const [label, setLabel] = useState(
    initialLabel || (mode === 'photo' ? 'Bathroom Sink' : 'Shampoo Bottle')
  );
  const [manualCode, setManualCode] = useState('');
  const cameraRef = useRef<CameraView | null>(null);
  const scannedLock = useRef(false);

  const handleTakePhoto = async () => {
    if (Platform.OS === 'web') {
      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        base64: true,
        quality: 0.4,
      });
      if (!picked.canceled && picked.assets[0]) {
        const asset = picked.assets[0];
        const sig = computePhotoSignatureFromBase64(asset.base64 || '');
        onSavePhoto?.({ uri: asset.uri, signature: sig, label: label.trim() || 'Reference Photo' });
        onClose();
      }
      return;
    }

    if (!cameraRef.current) return;
    const pic = await cameraRef.current.takePictureAsync({
      base64: true,
      quality: 0.35,
    });
    if (pic?.uri) {
      const sig = computePhotoSignatureFromBase64(pic.base64 || '');
      onSavePhoto?.({ uri: pic.uri, signature: sig, label: label.trim() || 'Reference Photo' });
      onClose();
    }
  };

  const handlePickFromLibrary = async () => {
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      base64: true,
      quality: 0.4,
    });
    if (!picked.canceled && picked.assets[0]) {
      const asset = picked.assets[0];
      const sig = computePhotoSignatureFromBase64(asset.base64 || '');
      onSavePhoto?.({ uri: asset.uri, signature: sig, label: label.trim() || 'Referentiefoto' });
      onClose();
    }
  };

  const handleBarcodeScanned = (result: BarcodeScanningResult) => {
    if (scannedLock.current) return;
    scannedLock.current = true;
    onSaveBarcode?.({
      code: result.data,
      format: result.type,
      label: label.trim() || 'Barcode item',
    });
    setTimeout(() => {
      scannedLock.current = false;
      onClose();
    }, 200);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>
            {mode === 'photo' ? 'Register Reference Photo' : 'Register Barcode / QR'}
          </Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={COLORS.white} />
          </TouchableOpacity>
        </View>

        <View style={styles.labelWrap}>
          <Text style={styles.inputLabel}>Spot or item name</Text>
          <TextInput
            value={label}
            onChangeText={setLabel}
            placeholder={mode === 'photo' ? 'e.g. Bathroom Sink, Coffee Maker' : 'e.g. Toothpaste'}
            placeholderTextColor={COLORS.textMuted}
            style={styles.input}
          />
        </View>

        {Platform.OS === 'web' ? (
          <View style={styles.webBox}>
            {mode === 'photo' ? (
              <TouchableOpacity style={styles.actionBtn} onPress={handlePickFromLibrary}>
                <Ionicons name="images-outline" size={22} color={COLORS.white} />
                <Text style={styles.actionBtnText}>Choose Reference Photo</Text>
              </TouchableOpacity>
            ) : (
              <>
                <Text style={styles.inputLabel}>Enter barcode / QR text (Web Preview)</Text>
                <TextInput
                  value={manualCode}
                  onChangeText={setManualCode}
                  placeholder="e.g. 8712345678901"
                  placeholderTextColor={COLORS.textMuted}
                  style={[styles.input, { width: '100%' }]}
                />
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => {
                    if (!manualCode.trim()) return;
                    onSaveBarcode?.({
                      code: manualCode.trim(),
                      label: label.trim() || 'Barcode Item',
                    });
                    onClose();
                  }}
                >
                  <Text style={styles.actionBtnText}>Save Code</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        ) : !permission?.granted ? (
          <View style={styles.webBox}>
            <Text style={styles.permText}>Camera access is required to register this item.</Text>
            <TouchableOpacity style={styles.actionBtn} onPress={requestPermission}>
              <Text style={styles.actionBtnText}>Allow Camera</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.cameraArea}>
            <CameraView
              ref={cameraRef}
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={
                mode === 'barcode'
                  ? {
                      barcodeTypes: [
                        'qr',
                        'ean13',
                        'ean8',
                        'upc_a',
                        'upc_e',
                        'code128',
                        'code39',
                      ],
                    }
                  : undefined
              }
              onBarcodeScanned={mode === 'barcode' ? handleBarcodeScanned : undefined}
            />
            {mode === 'barcode' && (
              <View style={styles.scanHint}>
                <Text style={styles.scanHintText}>Point the camera at a barcode or QR code</Text>
              </View>
            )}
          </View>
        )}

        {mode === 'photo' && Platform.OS !== 'web' && permission?.granted && (
          <View style={styles.footerBtns}>
            <TouchableOpacity style={styles.secondaryBtn} onPress={handlePickFromLibrary}>
              <Ionicons name="images-outline" size={20} color={COLORS.white} />
              <Text style={styles.secondaryBtnText}>Library</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.actionBtn, { flex: 1 }]} onPress={handleTakePhoto}>
              <Ionicons name="camera" size={22} color={COLORS.white} />
              <Text style={styles.actionBtnText}>Save Photo</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    paddingTop: 56,
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '800',
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelWrap: {
    gap: 6,
  },
  inputLabel: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  input: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: COLORS.white,
    fontSize: 15,
  },
  cameraArea: {
    flex: 1,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#000',
    justifyContent: 'flex-end',
  },
  scanHint: {
    backgroundColor: 'rgba(0,0,0,0.65)',
    padding: 14,
    alignItems: 'center',
  },
  scanHintText: {
    color: COLORS.white,
    fontWeight: '700',
  },
  webBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 20,
  },
  permText: {
    color: COLORS.textSecondary,
    textAlign: 'center',
    fontSize: 15,
  },
  footerBtns: {
    flexDirection: 'row',
    gap: 10,
  },
  actionBtn: {
    height: 54,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 20,
  },
  actionBtnText: {
    color: COLORS.white,
    fontWeight: '800',
    fontSize: 15,
  },
  secondaryBtn: {
    height: 54,
    borderRadius: 14,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16,
  },
  secondaryBtnText: {
    color: COLORS.white,
    fontWeight: '700',
  },
});
