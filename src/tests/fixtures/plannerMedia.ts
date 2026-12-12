import type { DocumentPickerResponse } from '@react-native-documents/picker';

// Picker responses use null for absent native metadata.
/* eslint-disable unicorn/no-null */

const BYTES_PER_SECOND = 32_000;
const RIFF_PREFIX_BYTES = 8;
const SIZE_FIELD_BYTES = 4;
const PCM_FORMAT = '666d74201000000001000100803e0000007d000002001000';
const PADDED_JUNK_CHUNK = '4a554e4b010000000000';

export const plannerPdfFixture: DocumentPickerResponse = {
  convertibleToMimeTypes: null,
  error: null,
  hasRequestedType: true,
  isVirtual: false,
  name: 'Lecture notes.pdf',
  nativeType: 'application/pdf',
  size: 100,
  type: 'application/pdf',
  uri: 'content://documents/lecture-notes',
};

export function plannerWaveFixture(seconds = 2, extraChunk = false) {
  const bytes = Buffer.concat([
    Buffer.from('RIFF'),
    Buffer.alloc(SIZE_FIELD_BYTES),
    Buffer.from('WAVE'),
    extraChunk ? Buffer.from(PADDED_JUNK_CHUNK, 'hex') : Buffer.alloc(0),
    Buffer.from(PCM_FORMAT, 'hex'),
    Buffer.from('data'),
    Buffer.alloc(SIZE_FIELD_BYTES),
  ]);
  const size = bytes.length + seconds * BYTES_PER_SECOND;
  bytes.writeUInt32LE(size - RIFF_PREFIX_BYTES, SIZE_FIELD_BYTES);
  bytes.writeUInt32LE(
    seconds * BYTES_PER_SECOND,
    bytes.length - SIZE_FIELD_BYTES,
  );
  return { bytes, size };
}
