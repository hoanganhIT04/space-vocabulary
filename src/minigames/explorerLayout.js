// Shared normalized placements keep the world usable when the viewport changes.
export function explorerLayout(width, height) {
  const compact = width <= 600;
  const short = height <= 520 && !compact;
  const left = Math.max(compact ? 12 : 24, (width - 1000) / 2);
  const right = width - left;
  const top = compact ? 242 : short ? 139 : 217;
  const bottom = Math.max(top + 130, height - (compact ? 123 : short ? 71 : 110));
  const slots = compact
    ? [[.16,.18],[.5,.18],[.84,.18],[.28,.47],[.72,.47],[.17,.76],[.58,.76]]
    : [[.14,.25],[.38,.25],[.62,.25],[.86,.25],[.24,.72],[.5,.72],[.76,.72]];
  const at = ([x,y]) => ({ x:left + (right-left)*x, y:top + (bottom-top)*y });
  return { left, right, top, bottom, objects:slots.map(at), player:at([compact ? .46 : .38,.94]), crystal:at([.9,.88]) };
}
