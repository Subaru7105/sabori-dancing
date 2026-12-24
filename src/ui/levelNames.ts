const NAMES = ['こっそり', 'つられ始め', 'ざわざわ', '職場崩壊', 'フィーバー', '社内フェス', '近所迷惑', '伝説の夜', 'もう戻れない'];

export const levelName = (level: number) => NAMES[Math.min(level, NAMES.length) - 1];
