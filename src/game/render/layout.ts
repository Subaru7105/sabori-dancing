/** オフィスの座標系と配置。タイル座標 (x=右下方向, y=左下方向, z=高さpx) を画面pxへ変換する */
export const STAGE_WIDTH = 400;
export const STAGE_HEIGHT = 296;
export const ORIGIN_X = 200;
export const ORIGIN_Y = 86;
export const ROOM = 12;
export const WALL_HEIGHT = 66;

export interface Point {
  x: number;
  y: number;
}

export function iso(x: number, y: number, z = 0): Point {
  return { x: ORIGIN_X + (x - y) * 16, y: ORIGIN_Y + (x + y) * 8 - z };
}

/** 右の壁 (y=0) にあるドアの範囲と高さ */
export const DOOR = { x0: 8, x1: 9.6, height: 44 };

/** 画面側が文字を重ねる位置 */
export const DOOR_ANCHOR = iso((DOOR.x0 + DOOR.x1) / 2, 0, DOOR.height + 8);
export const PLAYER_SEAT: Point = { x: 6, y: 8 };
