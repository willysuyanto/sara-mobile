import type { MediaProblem, PlannerMedia } from './media';

import {
  errorCodes,
  isErrorWithCode,
  pick,
  releaseSecureAccess,
  types,
} from '@react-native-documents/picker';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, Keyboard, Platform } from 'react-native';
import AudioRecord from 'react-native-audio-record';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import {
  check,
  openSettings,
  PERMISSIONS,
  request,
  RESULTS,
} from 'react-native-permissions';

import {
  AUDIO_SAMPLE_RATE,
  PlannerMediaError,
  preparePlannerFile,
  preparePlannerRecording,
  removePlannerMedia,
} from './media';

type Navigation = {
  addListener: (event: 'blur' | 'focus', callback: () => void) => () => void;
};
const MAX_IMAGE_DIMENSION = 3000;
const IMAGE_QUALITY = 0.8;
const TIMER_INTERVAL = 1000;
// Stop before the 60-second API boundary to leave room for native stop latency.
const RECORDING_LIMIT = 59_000;

export default function usePlannerMedia(
  navigation: Navigation,
  initialAsset?: PlannerMedia,
) {
  const { t } = useTranslation();
  const [asset, setAsset] = useState<PlannerMedia | undefined>(initialAsset);
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [sheet, setSheet] = useState(false);
  const [problem, setProblem] = useState<MediaProblem>();
  const mounted = useRef(true);
  const focused = useRef(true);
  const working = useRef(false);
  const recorder = useRef(false);
  const selected = useRef<PlannerMedia | undefined>(initialAsset);
  const startedAt = useRef(0);
  const interval = useRef<ReturnType<typeof setInterval> | undefined>(
    undefined,
  );
  const deadline = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const canRecord = () =>
    mounted.current && focused.current && AppState.currentState === 'active';

  const report = useCallback((error: unknown) => {
    if (mounted.current)
      setProblem(
        error instanceof PlannerMediaError ? error.problem : 'unreadable',
      );
  }, []);
  const discard = useCallback(
    async (uri: string) => {
      try {
        await removePlannerMedia(uri);
      } catch {
        report(new PlannerMediaError('cleanupFailed'));
      }
    },
    [report],
  );
  const replace = useCallback(
    async (next?: PlannerMedia) => {
      const previous = selected.current;
      selected.current = mounted.current ? next : undefined;
      if (mounted.current) setAsset(next);
      else if (next) await discard(next.uri);
      if (previous) await discard(previous.uri);
    },
    [discard],
  );

  const remove = useCallback(() => {
    void replace();
  }, [replace]);

  const stop = useCallback(async () => {
    if (!recorder.current) return;
    recorder.current = false;
    clearInterval(interval.current);
    clearTimeout(deadline.current);
    working.current = true;
    if (mounted.current) {
      setRecording(false);
      setBusy(true);
    }
    let path: string | undefined;
    try {
      path = await AudioRecord.stop();
      await replace(await preparePlannerRecording(path));
    } catch (error) {
      if (path) await discard(path);
      report(
        error === undefined || error instanceof PlannerMediaError
          ? error
          : new PlannerMediaError('recordingFailed'),
      );
    } finally {
      working.current = false;
      if (mounted.current) setBusy(false);
    }
  }, [discard, replace, report]);

  useEffect(() => {
    mounted.current = true;
    const blur = navigation.addListener('blur', () => {
      focused.current = false;
      void stop();
    });
    const focus = navigation.addListener('focus', () => {
      focused.current = true;
    });
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') void stop();
    });
    return () => {
      mounted.current = false;
      focused.current = false;
      blur();
      focus();
      subscription.remove();
      void stop();
      if (selected.current) {
        void discard(selected.current.uri);
        selected.current = undefined;
      }
    };
  }, [discard, navigation, stop]);

  const permission = async (kind: 'camera' | 'microphone') => {
    const name =
      kind === 'camera'
        ? PERMISSIONS.IOS.CAMERA
        : Platform.OS === 'ios'
          ? PERMISSIONS.IOS.MICROPHONE
          : PERMISSIONS.ANDROID.RECORD_AUDIO;
    let status = await check(name);
    if (status === RESULTS.DENIED) status = await request(name);
    if (status === RESULTS.GRANTED) return true;
    if (mounted.current)
      setProblem(
        status === RESULTS.UNAVAILABLE
          ? 'unavailable'
          : kind === 'camera'
            ? status === RESULTS.BLOCKED
              ? 'cameraBlocked'
              : 'cameraDenied'
            : status === RESULTS.BLOCKED
              ? 'microphoneBlocked'
              : 'microphoneDenied',
      );
    return false;
  };
  const choose = async (source: 'camera' | 'document' | 'image') => {
    if (working.current || recorder.current) return;
    working.current = true;
    setSheet(false);
    setBusy(true);
    Keyboard.dismiss();
    try {
      let next: PlannerMedia;
      if (source === 'document') {
        const [file] = await pick({
          allowMultiSelection: false,
          mode: 'open',
          type: [types.pdf],
        });
        try {
          if (!file.hasRequestedType) throw new PlannerMediaError('format');
          next = await preparePlannerFile(
            {
              mime: file.type,
              name: file.name,
              size: file.size,
              uri: file.uri,
            },
            'document',
          );
        } finally {
          if (Platform.OS === 'ios') await releaseSecureAccess([file.uri]);
        }
      } else {
        if (
          source === 'camera' &&
          Platform.OS === 'ios' &&
          !(await permission('camera'))
        )
          return;
        if (!mounted.current || !focused.current) return;
        const options = {
          assetRepresentationMode: 'compatible',
          includeBase64: false,
          includeExtra: false,
          maxHeight: MAX_IMAGE_DIMENSION,
          maxWidth: MAX_IMAGE_DIMENSION,
          mediaType: 'photo',
          quality: IMAGE_QUALITY,
          saveToPhotos: false,
          selectionLimit: 1,
        } as const;
        const result = await (source === 'camera'
          ? launchCamera(options)
          : launchImageLibrary(options));
        if (result.didCancel) return;
        if (result.errorCode)
          throw new PlannerMediaError(
            result.errorCode === 'camera_unavailable'
              ? 'unavailable'
              : 'unreadable',
          );
        const image = result.assets?.[0];
        if (!image?.uri) throw new PlannerMediaError('unreadable');
        next = await preparePlannerFile(
          {
            mime: image.type,
            name: image.fileName,
            size: image.fileSize,
            uri: image.uri,
          },
          'image',
        );
      }
      await replace(next);
    } catch (error) {
      if (
        !isErrorWithCode(error) ||
        error.code !== errorCodes.OPERATION_CANCELED
      )
        report(error);
    } finally {
      working.current = false;
      if (mounted.current) setBusy(false);
    }
  };
  const voice = async () => {
    Keyboard.dismiss();
    if (working.current) return;
    if (recorder.current) {
      await stop();
      return;
    }
    working.current = true;
    setBusy(true);
    try {
      if (!(await permission('microphone')) || !canRecord()) return;
      AudioRecord.init({
        audioSource: 6,
        bitsPerSample: 16,
        channels: 1,
        sampleRate: AUDIO_SAMPLE_RATE,
        wavFile: `sara-planner-${Date.now()}.wav`,
      });
      AudioRecord.start();
      recorder.current = true;
      if (!canRecord()) {
        await stop();
        return;
      }
      startedAt.current = Date.now();
      setSeconds(0);
      setRecording(true);
      interval.current = setInterval(() => {
        setSeconds(
          Math.floor((Date.now() - startedAt.current) / TIMER_INTERVAL),
        );
      }, TIMER_INTERVAL);
      deadline.current = setTimeout(() => {
        void stop();
      }, RECORDING_LIMIT);
    } catch {
      if (recorder.current) {
        recorder.current = false;
        await AudioRecord.stop().catch(() => undefined);
      }
      report(new PlannerMediaError('recordingFailed'));
    } finally {
      working.current = false;
      if (mounted.current) setBusy(false);
    }
  };
  return {
    asset,
    busy,
    choose,
    clearProblem: () => {
      setProblem(undefined);
    },
    closeSheet: () => {
      setSheet(false);
    },
    composer: {
      attachment: asset
        ? {
            name: asset.name,
            previewUri: asset.kind === 'image' ? asset.uri : undefined,
          }
        : undefined,
      listening: recording,
      listeningText: recording
        ? t('planning.media.recording', { seconds })
        : undefined,
    },
    openSheet: () => {
      Keyboard.dismiss();
      if (!working.current && !recorder.current) setSheet(true);
    },
    problem,
    recording,
    remove,
    seconds,
    settings: async () => {
      try {
        await openSettings('application');
        setProblem(undefined);
      } catch {
        setProblem('settingsFailed');
      }
    },
    sheet,
    showPending: () => {
      setProblem('pending');
    },
    stop,
    take: () => {
      const current = selected.current;
      selected.current = undefined;
      setAsset(undefined);
      return current;
    },
    voice,
  };
}
