/** 選べるBGM。譜面は game/audio/scores.ts にある */
export const TRACKS = [
  { id: 'disco', title: '残業ディスコ', bpm: 126, unlockLevel: 1 },
  { id: 'ondo', title: '窓際音頭', bpm: 112, unlockLevel: 1 },
  { id: 'samba', title: '有給サンバ', bpm: 132, unlockLevel: 1 },
  /** ここから下は、届いた瞬間に自動で切り替わり、以後は選べるようになる */
  { id: 'euro', title: '定時退社ユーロ', bpm: 152, unlockLevel: 10 },
  { id: 'metal', title: '始末書メタル', bpm: 168, unlockLevel: 15 },
] as const;

export type Track = (typeof TRACKS)[number];
export type TrackId = Track['id'];

export const isTrack = (id: string): id is TrackId => TRACKS.some((t) => t.id === id);
export const trackOf = (id: TrackId): Track => TRACKS.find((t) => t.id === id)!;
