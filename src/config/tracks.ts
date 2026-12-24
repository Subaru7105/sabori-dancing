/** 選べるBGM。譜面は game/audio/scores.ts にある */
export const TRACKS = [
  { id: 'disco', title: '残業ディスコ', bpm: 126, unlockLevel: 1 },
  { id: 'ondo', title: '窓際音頭', bpm: 112, unlockLevel: 1 },
  /** 届いた瞬間に自動で切り替わり、以後は選べるようになる */
  { id: 'euro', title: '定時退社ユーロ', bpm: 152, unlockLevel: 10 },
] as const;

export type Track = (typeof TRACKS)[number];
export type TrackId = Track['id'];

export const trackOf = (id: TrackId): Track => TRACKS.find((t) => t.id === id)!;
