import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { PhotoMissionConfig } from '../../types/alarm';
import {
  comparePhotoSignatures,
  computePhotoSignatureFromBase64,
} from '../../utils/photoMatcher';
import { COLORS } from '../../theme/colors';

interface Props {
  config: PhotoMissionConfig;
  onActivity: () => void;
  onComplete: () => void;
}

export const PhotoMission: React.FC<Props> = ({ config, onActivity, onComplete }) => {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView | null>(null);
  const [checking, setChecking] = useState(false);
  const [showGhost, setShowGhost] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [lastScore, setLastScore] = useState<number | null>(null);

  const hasReference = Boolean(config.referencePhotoUri && config.referenceSignature.length > 0);

  const handleCapture = async () => {
    onActivity();
    if (Platform.OS === 'web') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onComplete();
      return;
    }
    if (!cameraRef.current || checking) return;
    setChecking(true);
    setFeedback(null);
    try {
      const pic = await cameraRef.current.takePictureAsync({
        base64: true,
        quality: 0.35,
      });

      if (!hasReference) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        onComplete();
        return;
      }

      if (!pic?.base64) {
        setFeedback('Could not read photo. Please try again.');
        setChecking(false);
        return;
      }

      const capturedSig = computePhotoSignatureFromBase64(pic.base64);
      const score = comparePhotoSignatures(config.referenceSignature, capturedSig);
      setLastScore(score);

      if (score >= config.threshold) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setFeedback(`Match! (${Math.round(score * 100)}%)`);
        setTimeout(() => onComplete(), 400);
      } else {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setFeedback(
          `Match ${Math.round(score * 100)}% (min ${Math.round(
            config.threshold * 100
          )}%). Move closer to "${config.referenceLabel}".`
        );
      }
    } catch {
      setFeedback('Camera error. Please try again.');
    } finally {
      setChecking(false);
    }
  };

  if (Platform.OS === 'web') {
    return (
      <View style={styles.centerBox}>
        <Ionicons name="camera-outline" size={56} color={COLORS.accentBlue} />
        <Text style={styles.title}>Photo Match: {config.referenceLabel}</Text>
        <Text style={styles.subText}>
          On your iPhone this opens the live camera to match your saved reference photo.
        </Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={handleCapture}>
          <Text style={styles.primaryBtnText}>Simulate Photo Match (Web Preview)</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!permission) {
    return (
      <View style={styles.centerBox}>
        <ActivityIndicator color={COLORS.primary} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.centerBox}>
        <Ionicons name="camera-outline" size={52} color={COLORS.accentBlue} />
        <Text style={styles.title}>Camera access required</Text>
        <Text style={styles.subText}>
          Allow camera access to take a matching photo of "{config.referenceLabel}".
        </Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={requestPermission}>
          <Text style={styles.primaryBtnText}>Allow Camera</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.topInfo}>
        <Text style={styles.targetLabel}>📸 Take photo of: {config.referenceLabel}</Text>
        {hasReference && (
          <TouchableOpacity
            style={styles.ghostToggle}
            onPress={() => {
              onActivity();
              setShowGhost((v) => !v);
            }}
          >
            <Text style={styles.ghostToggleText}>{showGhost ? 'Overlay Off' : 'Overlay On'}</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.cameraFrame}>
        <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" />
        {hasReference && showGhost && (
          <Image
            source={{ uri: config.referencePhotoUri }}
            style={[StyleSheet.absoluteFill, { opacity: 0.28 }]}
            resizeMode="cover"
          />
        )}
        {hasReference && (
          <Image
            source={{ uri: config.referencePhotoUri }}
            style={styles.refThumb}
            resizeMode="cover"
          />
        )}
      </View>

      {feedback && (
        <View
          style={[
            styles.feedbackBox,
            lastScore !== null && lastScore >= config.threshold
              ? styles.feedbackOk
              : styles.feedbackErr,
          ]}
        >
          <Text style={styles.feedbackText}>{feedback}</Text>
        </View>
      )}

      <TouchableOpacity
        disabled={checking}
        activeOpacity={0.8}
        style={styles.shutterBtn}
        onPress={handleCapture}
      >
        {checking ? (
          <ActivityIndicator color={COLORS.white} />
        ) : (
          <>
            <Ionicons name="camera" size={24} color={COLORS.white} />
            <Text style={styles.shutterText}>TAKE PHOTO & VERIFY</Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    paddingHorizontal: 16,
    gap: 12,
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
    lineHeight: 20,
  },
  topInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  targetLabel: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 15,
    flex: 1,
  },
  ghostToggle: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  ghostToggleText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },
  cameraFrame: {
    flex: 1,
    minHeight: 280,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: '#000',
  },
  refThumb: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 84,
    height: 112,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  feedbackBox: {
    padding: 10,
    borderRadius: 12,
  },
  feedbackOk: {
    backgroundColor: 'rgba(34, 197, 94, 0.25)',
  },
  feedbackErr: {
    backgroundColor: 'rgba(239, 68, 68, 0.25)',
  },
  feedbackText: {
    color: COLORS.white,
    textAlign: 'center',
    fontWeight: '700',
    fontSize: 13,
  },
  shutterBtn: {
    height: 56,
    borderRadius: 16,
    backgroundColor: COLORS.accentBlue,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 8,
  },
  shutterText: {
    color: COLORS.white,
    fontWeight: '800',
    fontSize: 15,
    letterSpacing: 0.6,
  },
  primaryBtn: {
    backgroundColor: COLORS.accentBlue,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 14,
  },
  primaryBtnText: {
    color: COLORS.white,
    fontWeight: '800',
  },
});
