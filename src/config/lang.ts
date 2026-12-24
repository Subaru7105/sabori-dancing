export type Lang = 'ja' | 'en';

export const isLang = (v: unknown): v is Lang => v === 'ja' || v === 'en';
