// Measure rendered nodes so the connector follows their offsets at every breakpoint.
export function connectLessonNodes(root) {
  const groups = [...root.querySelectorAll('.path-nodes')];
  let active = true;
  let frame;

  function draw() {
    for (const group of groups) {
      const svg = group.querySelector('.lesson-connector');
      const bounds = group.getBoundingClientRect();
      if (!bounds.width || !bounds.height) continue;
      const points = [...group.querySelectorAll('.lesson-node')].map(node => {
        const rect = node.getBoundingClientRect();
        return { x: rect.left + rect.width / 2 - bounds.left, y: rect.top + rect.height / 2 - bounds.top };
      });
      const commands = points.map((point, index) => {
        if (!index) return `M ${point.x} ${point.y}`;
        const previous = points[index - 1];
        const middle = (previous.y + point.y) / 2;
        return `C ${previous.x} ${middle}, ${point.x} ${middle}, ${point.x} ${point.y}`;
      });
      svg.setAttribute('viewBox', `0 0 ${bounds.width} ${bounds.height}`);
      svg.querySelector('path').setAttribute('d', commands.join(' '));
    }
  }

  function schedule() {
    if (!active) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  }

  const observer = new ResizeObserver(schedule);
  groups.forEach(group => {
    observer.observe(group);
    group.querySelectorAll('.lesson-node').forEach(node => observer.observe(node));
  });
  document.fonts?.ready.then(schedule);
  schedule();

  return () => {
    active = false;
    observer.disconnect();
    cancelAnimationFrame(frame);
  };
}
