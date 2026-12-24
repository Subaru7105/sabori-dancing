import type { Lang } from './lang';
import { trackOf, type TrackId } from './tracks';

/** タイトル画面での並び順。左へスワイプすると次へ進む */
export const THEME_IDS = ['office', 'classroom'] as const;
export type ThemeId = (typeof THEME_IDS)[number];
export const isTheme = (id: string): id is ThemeId => THEME_IDS.some((t) => t === id);

/** 舞台ごとの言葉。ルールと数値はどの舞台でも同じ */
export interface Theme {
  place: string;
  /** 見張り役 */
  boss: string;
  /** サボらずにやるべきこと。「〜に戻る」に続く形 */
  work: string;
  working: string;
  start: string;
  rest: string;
  /** 体力が尽きたときの判子と一言 */
  exhausted: { stamp: string; text: string };
  /** 盛り上がりの呼び名。上司が1回戻るごとに次へ進み、最後の1つはそれ以降ずっと使う。英語は横向きの画面に収まる13文字まで */
  moods: readonly string[];
  /** 舞台に合わせて言い換える曲名 */
  songs: Partial<Record<TrackId, string>>;
}

const THEMES: Record<Lang, Record<ThemeId, Theme>> = {
  ja: {
    office: {
      place: 'オフィス', boss: '上司', work: '仕事', working: '仕事中', start: '出勤する', rest: '休憩中',
      exhausted: { stamp: '過労', text: '働きすぎて倒れてしまった……' },
      moods: ['こっそり', 'つられ始め', 'ざわざわ', '職場崩壊', 'フィーバー', '社内フェス', '近所迷惑', '伝説の夜', 'もう戻れない'],
      songs: {},
    },
    classroom: {
      place: '教室', boss: '先生', work: '自習', working: '自習中', start: '登校する', rest: '休み時間',
      exhausted: { stamp: '知恵熱', text: '勉強しすぎて倒れてしまった……' },
      moods: ['こっそり', 'つられ始め', 'ざわざわ', '学級崩壊', 'フィーバー', '文化祭', '近所迷惑', '伝説の世代', 'もう戻れない'],
      songs: { disco: '居残りディスコ', samba: '早退サンバ', euro: '下校時刻ユーロ', metal: '反省文メタル' },
    },
  },
  en: {
    office: {
      place: 'Office', boss: 'the boss', work: 'work', working: 'Working', start: 'Clock in', rest: 'On a break',
      exhausted: { stamp: 'BURNOUT', text: 'You worked until you dropped…' },
      moods: ['On the sly', 'Catching on', 'Getting loud', 'Office chaos', 'Dance fever', 'Office party', 'Way too loud', 'Legendary', 'No going back'],
      songs: {},
    },
    classroom: {
      place: 'Classroom', boss: 'the teacher', work: 'studying', working: 'Studying', start: 'To class', rest: 'Recess',
      exhausted: { stamp: 'BRAIN FRIED', text: 'You studied until you dropped…' },
      moods: ['On the sly', 'Catching on', 'Getting loud', 'Class chaos', 'Dance fever', 'School fest', 'Way too loud', 'Class legends', 'No going back'],
      songs: { disco: 'Detention Disco', samba: 'Early Exit Samba', euro: 'Last Bell Eurobeat', metal: 'Written Apology Metal' },
    },
  },
};

export const themeOf = (id: ThemeId, lang: Lang): Theme => THEMES[lang][id];
export const moodName = (theme: Theme, returns: number) => theme.moods[Math.min(returns, theme.moods.length - 1)];
export const songTitle = (id: TrackId, theme: ThemeId, lang: Lang) => themeOf(theme, lang).songs[id] ?? trackOf(id).title[lang];
