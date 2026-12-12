import { FileSystem } from 'react-native-file-access';

import { plannerWaveFixture } from '@/tests/fixtures/plannerMedia';

import {
  MAX_AUDIO_BYTES,
  MAX_FILE_BYTES,
  PlannerMediaError,
  preparePlannerFile,
  preparePlannerRecording,
  removePlannerMedia,
  waveDuration,
} from './media';

const FILE_BYTES = 100;
const fileMocks = {
  cp: jest.spyOn(FileSystem, 'cp'),
  exists: jest.spyOn(FileSystem, 'exists'),
  read: jest.spyOn(FileSystem, 'readFileChunk'),
  stat: jest.spyOn(FileSystem, 'stat'),
  unlink: jest.spyOn(FileSystem, 'unlink'),
};
const stat = (size: number) => ({
  filename: 'notes',
  lastModified: 0,
  path: '/cache/test',
  size,
  type: 'file' as const,
});

beforeEach(() => {
  jest.clearAllMocks();
  fileMocks.stat.mockResolvedValue(stat(FILE_BYTES));
  fileMocks.read.mockResolvedValue(Buffer.from('%PDF-1.7').toString('base64'));
  fileMocks.exists.mockResolvedValue(false);
});

it('verifies 16kHz mono PCM WAV including padded ancillary chunks', () => {
  for (const extra of [false, true]) {
    const header = plannerWaveFixture(2, extra);
    expect(waveDuration(header.bytes, header.size)).toBe(2);
  }
});
it.each([{ seconds: 0 }, { seconds: 0.5 }, { seconds: 61 }])(
  'rejects a WAV duration of $seconds seconds',
  ({ seconds }) => {
    const header = plannerWaveFixture(seconds);
    expect(() => waveDuration(header.bytes, header.size)).toThrow(
      PlannerMediaError,
    );
  },
);
it('rejects encoded audio, stereo, wrong sample rate, bit depth and corrupt lengths', () => {
  const changes = [
    { offset: 20, value: 3 },
    { offset: 22, value: 2 },
    { offset: 24, value: 48_000, wide: true },
    { offset: 34, value: 24 },
    { offset: 4, value: 0, wide: true },
  ];
  for (const { offset, value, wide } of changes) {
    const header = plannerWaveFixture();
    if (wide) header.bytes.writeUInt32LE(value, offset);
    else header.bytes.writeUInt16LE(value, offset);
    expect(() => waveDuration(header.bytes, header.size)).toThrow(
      PlannerMediaError,
    );
  }
  expect(() => waveDuration(new Uint8Array(0), 0)).toThrow(PlannerMediaError);
});
it('copies only supported, verified PDFs into an app-owned cache path', async () => {
  const file = await preparePlannerFile(
    {
      mime: 'application/pdf',
      name: 'Notes.pdf',
      uri: 'content://provider/123',
    },
    'document',
  );
  expect(file).toMatchObject({
    kind: 'document',
    mime: 'application/pdf',
    name: 'Notes.pdf',
    size: FILE_BYTES,
  });
  expect(fileMocks.cp).toHaveBeenCalledWith(
    'content://provider/123',
    expect.stringMatching(/^\/cache\/sara-planner-.*\.pdf$/),
  );
});
it('uses actual file size when picker metadata is missing or incorrect', async () => {
  fileMocks.stat.mockResolvedValueOnce(stat(MAX_FILE_BYTES + 1));
  await expect(
    preparePlannerFile(
      { mime: 'application/pdf', size: 1, uri: 'file://notes' },
      'document',
    ),
  ).rejects.toMatchObject({ problem: 'tooLarge' });
  expect(fileMocks.cp).not.toHaveBeenCalled();
});
it('rejects unreadable files, unsupported formats and disguised files without replacing user originals', async () => {
  await expect(
    preparePlannerFile({ mime: 'image/heic', uri: '/photo.heic' }, 'image'),
  ).rejects.toMatchObject({ problem: 'format' });
  fileMocks.stat.mockResolvedValueOnce(stat(0));
  await expect(
    preparePlannerFile(
      { mime: 'application/pdf', uri: '/empty.pdf' },
      'document',
    ),
  ).rejects.toMatchObject({ problem: 'unreadable' });
  fileMocks.exists.mockResolvedValue(true);
  fileMocks.read.mockResolvedValue(
    Buffer.from('not really a pdf').toString('base64'),
  );
  await expect(
    preparePlannerFile(
      { mime: 'application/pdf', uri: '/original.pdf' },
      'document',
    ),
  ).rejects.toMatchObject({ problem: 'format' });
  expect(fileMocks.unlink).not.toHaveBeenCalledWith('/original.pdf');
  expect(fileMocks.unlink).toHaveBeenCalledWith(
    expect.stringContaining('/cache/sara-planner-'),
  );
});
it('validates finalized recording bytes rather than trusting the native MB/duration metadata', async () => {
  const header = plannerWaveFixture();
  fileMocks.stat.mockResolvedValueOnce(stat(header.size));
  fileMocks.read.mockResolvedValueOnce(header.bytes.toString('base64'));
  await expect(
    preparePlannerRecording('/cache/SaraPlanner/test.wav'),
  ).resolves.toMatchObject({
    duration: 2,
    mime: 'audio/wav',
    size: header.size,
  });
  fileMocks.stat.mockResolvedValueOnce(stat(MAX_AUDIO_BYTES + 1));
  await expect(
    preparePlannerRecording('/cache/SaraPlanner/test.wav'),
  ).rejects.toMatchObject({ problem: 'tooLarge' });
});
it('never deletes a user-owned original', async () => {
  await expect(
    removePlannerMedia('content://photos/original'),
  ).rejects.toMatchObject({ problem: 'cleanupFailed' });
  expect(fileMocks.unlink).not.toHaveBeenCalled();
});
