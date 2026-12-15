export function asteroidLayout(width, height) {
  const short = height < 560;
  const dockHeight = short ? 111 : width <= 720 ? 140 : 150;
  const shipY = height - (short ? 10 : 20) - dockHeight - 43;
  return { shipY, defenseY:shipY-45 };
}
