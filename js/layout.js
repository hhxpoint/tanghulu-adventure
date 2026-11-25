// 布局与安全区：把"刘海/圆角/底部横条"变成可计算的数值
// 设计基准 375×667；HUD 与按钮都从这里取偏移，避免在 iPhone 上被挡住。

export function insetsFrom(info) {
  const h = (info && (info.windowHeight || info.screenHeight)) || 667;
  const w = (info && (info.windowWidth || info.screenWidth)) || 375;
  const sa = info && info.safeArea;
  if (!sa) return { top: 0, bottom: 0, left: 0, right: 0 };
  const top = Math.max(0, sa.top || 0);
  const bottom = Math.max(0, h - (sa.bottom !== undefined ? sa.bottom : h));
  const left = Math.max(0, sa.left || 0);
  const right = Math.max(0, w - (sa.right !== undefined ? sa.right : w));
  return { top, bottom, left, right };
}

// HUD 顶部起点：安全区 + 一点呼吸
export function hudTop(view) {
  return 16 + ((view && view.insets && view.insets.top) || 0);
}

// 底部可用位置：避开 Home Indicator
export function safeBottom(view) {
  return (view && view.height ? view.height : 667) - ((view && view.insets && view.insets.bottom) || 0);
}

// 最小可点击尺寸（小游戏里 44px 是常用下限）
export const MIN_TOUCH = 44;

export function hitRect(rect, x, y, pad) {
  const p = pad === undefined ? 0 : pad;
  return x >= rect.x - p && x <= rect.x + rect.w + p && y >= rect.y - p && y <= rect.y + rect.h + p;
}
