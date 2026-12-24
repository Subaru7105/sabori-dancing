/** 選べるBGM。譜面は game/audio/scores.ts にある */
export const TRACKS = [
  { id: 'disco', title: { ja: '残業ディスコ', en: 'Overtime Disco' }, bpm: 126, unlockLevel: 1 },
  { id: 'ondo', title: { ja: '窓際音頭', en: 'Window Seat Ondo' }, bpm: 112, unlockLevel: 1 },
  { id: 'samba', title: { ja: '有給サンバ', en: 'Paid Leave Samba' }, bpm: 132, unlockLevel: 1 },
  /** ここから下は、届いた瞬間に自動で切り替わり、以後は選べるようになる */
  { id: 'euro', title: { ja: '定時退社ユーロ', en: 'Clock-Out Eurobeat' }, bpm: 152, unlockLevel: 10 },
  { id: 'metal', title: { ja: '始末書メタル', en: 'Incident Report Metal' }, bpm: 168, unlockLevel: 15 },
] as const;

export type Track = (typeof TRACKS)[number];
export type TrackId = Track['id'];

export const isTrack = (id: string): id is TrackId => TRACKS.some((t) => t.id === id);
export const trackOf = (id: TrackId): Track => TRACKS.find((t) => t.id === id)!;
