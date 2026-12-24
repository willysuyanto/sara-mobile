import { localizeAssistantMessage } from './localizeAssistantMessage';

it('localizes known system replies in both directions and preserves generated history', () => {
  const indonesian = 'Draft sudah disiapkan. Tinjau jadwal sebelum menyimpan.';
  const english = 'Your draft is ready. Review the schedule before saving.';
  expect(localizeAssistantMessage(indonesian, 'en-EN')).toBe(english);
  expect(localizeAssistantMessage(english, 'id-ID')).toBe(indonesian);
  const original = 'Rapat Budi pada 15 Januari pukul 09.00 WITA?';
  expect(localizeAssistantMessage(original, 'en-EN')).toBe(original);
});
