const templates = [
  [
    'Tinjau jadwal ini, lalu tekan konfirmasi untuk menyimpan.',
    'Review the schedule, then confirm to save it.',
  ],
  [
    'Lengkapi detail jadwal yang masih kurang sebelum menyimpan.',
    'Complete the missing schedule details before saving.',
  ],
  [
    'Draft sudah disiapkan. Tinjau jadwal sebelum menyimpan.',
    'Your draft is ready. Review the schedule before saving.',
  ],
  ['Silakan jelaskan rencanamu.', 'Tell me about your plans.'],
  ['Jadwal sudah tersimpan.', 'The schedule is already saved.'],
  ['Jadwal berhasil disimpan.', 'The schedule was saved successfully.'],
] as const;

export function localizeAssistantMessage(text: string, locale: string) {
  const template = templates.find(([id, en]) => text === id || text === en);
  return template ? template[locale === 'en-EN' ? 1 : 0] : text;
}
