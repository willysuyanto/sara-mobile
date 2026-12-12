import { Dirs, FileSystem } from 'react-native-file-access';

export type MediaProblem =
  | 'cameraBlocked'
  | 'cameraDenied'
  | 'cleanupFailed'
  | 'duration'
  | 'format'
  | 'microphoneBlocked'
  | 'microphoneDenied'
  | 'pending'
  | 'recordingFailed'
  | 'settingsFailed'
  | 'tooLarge'
  | 'unavailable'
  | 'unreadable';
export type PlannerMedia = {
  duration?: number;
  kind: 'audio' | 'document' | 'image';
  mime: string;
  name: string;
  size: number;
  uri: string;
};
export class PlannerMediaError extends Error {
  constructor(readonly problem: MediaProblem) {
    super(problem);
    this.name = 'PlannerMediaError';
  }
}
const MEBIBYTE = 1_048_576;
export const MAX_FILE_BYTES = 5 * MEBIBYTE;
export const MAX_AUDIO_BYTES = 2 * MEBIBYTE;
export const AUDIO_SAMPLE_RATE = 16_000;
export const MAX_RECORDING_SECONDS = 60;
const HEADER_BYTES = 4096;
const BITS_PER_SAMPLE = 16;
const BYTES_PER_SECOND = 32_000;
const CHUNK_HEADER_BYTES = 8;
const FORMAT_BYTES = 16;
const RIFF_HEADER_BYTES = 12;
const JPEG_MARKER = 0xff;
const JPEG_START = 0xd8;
let copySequence = 0;

export async function preparePlannerFile(
  source: {
    mime?: null | string;
    name?: null | string;
    size?: null | number;
    uri: string;
  },
  kind: 'document' | 'image',
): Promise<PlannerMedia> {
  const mime = source.mime?.toLowerCase();
  const extension =
    mime === 'application/pdf' && kind === 'document'
      ? 'pdf'
      : kind === 'image'
        ? (
            {
              'image/jpeg': 'jpg',
              'image/png': 'png',
              'image/webp': 'webp',
            } as Record<string, string | undefined>
          )[mime ?? '']
        : undefined;
  if (!mime || !extension) throw new PlannerMediaError('format');
  if (source.uri.startsWith('content://')) {
    if ((source.size ?? 0) > MAX_FILE_BYTES)
      throw new PlannerMediaError('tooLarge');
  } else {
    const original = await FileSystem.stat(source.uri);
    if (!Number.isFinite(original.size) || original.size <= 0)
      throw new PlannerMediaError('unreadable');
    if (original.size > MAX_FILE_BYTES) throw new PlannerMediaError('tooLarge');
  }
  const uri = `${Dirs.CacheDir}/sara-planner-${Date.now()}-${++copySequence}.${extension}`;
  try {
    await FileSystem.cp(source.uri, uri);
    const stat = await FileSystem.stat(uri);
    if (!Number.isFinite(stat.size) || stat.size <= 0)
      throw new PlannerMediaError('unreadable');
    if (stat.size > MAX_FILE_BYTES) throw new PlannerMediaError('tooLarge');
    const bytes = bytesFromBase64(
      await FileSystem.readFileChunk(uri, 0, RIFF_HEADER_BYTES, 'base64'),
    );
    if (!matchesFile(bytes, mime)) throw new PlannerMediaError('format');
    return {
      kind,
      mime,
      name: source.name?.trim() ? source.name : `planning.${extension}`,
      size: stat.size,
      uri,
    };
  } catch (error) {
    await removePlannerMedia(uri);
    throw error;
  }
}
export async function preparePlannerRecording(
  uri: string,
): Promise<PlannerMedia> {
  const stat = await FileSystem.stat(uri);
  if (stat.size > MAX_AUDIO_BYTES) throw new PlannerMediaError('tooLarge');
  const bytes = bytesFromBase64(
    await FileSystem.readFileChunk(uri, 0, HEADER_BYTES, 'base64'),
  );
  const duration = waveDuration(bytes, stat.size);
  return {
    duration,
    kind: 'audio',
    mime: 'audio/wav',
    name: 'planning-voice.wav',
    size: stat.size,
    uri,
  };
}
export async function removePlannerMedia(uri: string) {
  const path = uri.replace(/^file:\/\//, '');
  if (
    !path.startsWith(`${Dirs.CacheDir}/sara-planner-`) &&
    !path.startsWith(`${Dirs.DocumentDir}/sara-planner-`)
  )
    throw new PlannerMediaError('cleanupFailed');
  if (await FileSystem.exists(uri)) await FileSystem.unlink(uri);
}

export function waveDuration(bytes: Uint8Array, size: number) {
  if (
    bytes.length < RIFF_HEADER_BYTES ||
    tag(bytes, 0, 4) !== 'RIFF' ||
    tag(bytes, CHUNK_HEADER_BYTES, 4) !== 'WAVE'
  )
    return invalid();
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(4, true) + CHUNK_HEADER_BYTES !== size) return invalid();
  let pcm = false;
  for (
    let offset = RIFF_HEADER_BYTES;
    offset + CHUNK_HEADER_BYTES <= bytes.length;
  ) {
    const length = view.getUint32(offset + 4, true);
    const start = offset + CHUNK_HEADER_BYTES;
    if (start + length > size) return invalid();
    if (tag(bytes, offset, 4) === 'fmt ') {
      if (length < FORMAT_BYTES || start + FORMAT_BYTES > bytes.length)
        return invalid();
      pcm =
        view.getUint16(start, true) === 1 &&
        view.getUint16(start + 2, true) === 1 &&
        view.getUint32(start + 4, true) === AUDIO_SAMPLE_RATE &&
        view.getUint32(start + CHUNK_HEADER_BYTES, true) === BYTES_PER_SECOND &&
        view.getUint16(start + RIFF_HEADER_BYTES, true) === 2 &&
        view.getUint16(start + FORMAT_BYTES - 2, true) === BITS_PER_SAMPLE;
    }
    if (tag(bytes, offset, 4) === 'data') {
      if (!pcm || length % 2 !== 0) return invalid();
      const duration = length / BYTES_PER_SECOND;
      if (duration < 1 || duration > MAX_RECORDING_SECONDS)
        throw new PlannerMediaError('duration');
      return duration;
    }
    offset = start + length + (length % 2);
  }
  return invalid();
}

function bytesFromBase64(value: string) {
  return Uint8Array.from(
    atob(value),
    (character) => character.codePointAt(0) ?? 0,
  );
}

function invalid(): never {
  throw new PlannerMediaError('format');
}

function matchesFile(bytes: Uint8Array, mime: string) {
  switch (mime) {
    case 'application/pdf': {
      return tag(bytes, 0, 5) === '%PDF-';
    }
    case 'image/jpeg': {
      return (
        bytes[0] === JPEG_MARKER &&
        bytes[1] === JPEG_START &&
        bytes[2] === JPEG_MARKER
      );
    }
    case 'image/png': {
      return tag(bytes, 0, CHUNK_HEADER_BYTES) === '\u0089PNG\r\n\u001A\n';
    }
    case 'image/webp': {
      return (
        tag(bytes, 0, 4) === 'RIFF' &&
        tag(bytes, CHUNK_HEADER_BYTES, 4) === 'WEBP'
      );
    }
    default: {
      return false;
    }
  }
}

function tag(bytes: Uint8Array, offset: number, length: number) {
  return String.fromCodePoint(...bytes.subarray(offset, offset + length));
}
