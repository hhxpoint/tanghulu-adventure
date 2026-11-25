// 相机与投影：所有坐标都从这里换算，避免"画在这里、算在那里"
// 基准设计尺寸 375×667，横向按实际宽度等比缩放，纵向按地平线比例布局。

export const DESIGN_WIDTH = 375;
export const DESIGN_HEIGHT = 667;

export const CAMERA = {
  focal: 180,       // 焦距（px·worldUnit）
  camHeight: 250,   // 相机离地高度
  playerZ: 150,     // 主角所在 z
  horizonRatio: 0.40
};

export const LANE_COUNT = 3;
export const LANE_WIDTH = 80;

export function createView(width, height) {
  const s = width / DESIGN_WIDTH;
  return {
    width,
    height,
    s,
    horizon: height * CAMERA.horizonRatio,
    focal: CAMERA.focal * s,
    camHeight: CAMERA.camHeight,
    playerZ: CAMERA.playerZ
  };
}

// 世界坐标 → 屏幕坐标
export function project(view, x, y, z) {
  const scale = view.focal / Math.max(z, 1);
  return {
    x: view.width / 2 + scale * x,
    y: view.horizon + scale * (view.camHeight - y),
    scale
  };
}

// z → 屏幕 y（地面）
export function groundY(view, z) {
  return view.horizon + (view.focal * view.camHeight) / Math.max(z, 1);
}

// 车道中心的世界 x
export function laneX(lane) {
  return (lane - 1) * LANE_WIDTH;
}

// 路面半宽（含路肩）
export function roadHalfWidth() {
  return (LANE_COUNT * LANE_WIDTH) / 2 + 22;
}

// 玩家所在的屏幕位置（脚底）
export function playerScreenPos(view) {
  return project(view, 0, 0, view.playerZ);
}

// 视口内可用的最大 z（用于裁剪）
export function maxVisibleZ(view) {
  return (view.focal * view.camHeight) / Math.max(view.height - view.horizon, 1);
}
