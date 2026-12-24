const PREFIX = 'sabori-office:';

/** プライベートモードなどで localStorage が使えなくてもゲームは続けられるようにする */
export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // 保存できない環境では、そのセッションの間だけ値を保持する
  }
}
