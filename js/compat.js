// 兼容层：老基础库没有 ctx.ellipse 时，用 arc + 缩放模拟。
// 同时补到原型上，保证后续创建的离屏上下文也能用。

export function patchContext(ctx) {
  if (!ctx || typeof ctx.ellipse === 'function') return ctx;

  const shim = function (x, y, rx, ry, rotation, start, end, anticlockwise) {
    ctx.save();
    ctx.translate(x, y);
    if (rotation) ctx.rotate(rotation);
    ctx.scale(Math.max(Math.abs(rx), 0.0001), Math.max(Math.abs(ry), 0.0001));
    ctx.arc(0, 0, 1, start || 0, end === undefined ? Math.PI * 2 : end, !!anticlockwise);
    ctx.restore();
  };

  try {
    ctx.ellipse = shim;
  } catch (e) {
    /* 某些实现是只读的，下面走原型 */
  }

  try {
    const proto = Object.getPrototypeOf(ctx);
    if (proto && typeof proto.ellipse !== 'function') proto.ellipse = shim;
  } catch (e) {
    /* ignore */
  }

  return ctx;
}
