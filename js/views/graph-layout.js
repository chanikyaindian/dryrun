// Group weakly connected vertices so disconnected parts have their own space.
export function graphLayout({ N: nodes, E: edges }, width, height) {
  const neighbors = new Map(nodes.map(node => [node, []]));
  for (const [from, to] of edges) {
    neighbors.get(from).push(to);
    neighbors.get(to).push(from);
  }
  const groups = [];
  const remaining = new Set(nodes);
  for (const node of nodes) {
    if (!remaining.delete(node)) continue;
    const group = [node];
    for (const current of group) {
      for (const next of neighbors.get(current)) {
        if (remaining.delete(next)) group.push(next);
      }
    }
    groups.push(group);
  }
  const columns = Math.min(groups.length || 1, Math.ceil(Math.sqrt(groups.length * width / height)) || 1);
  const rows = Math.ceil(groups.length / columns) || 1;
  const cellWidth = width / columns;
  const cellHeight = height / rows;
  const positions = new Map();
  groups.forEach((group, index) => {
    const row = Math.floor(index / columns);
    const count = Math.min(columns, groups.length - row * columns);
    const cx = (index % columns + .5) * cellWidth + (width - count * cellWidth) / 2;
    const cy = (row + .5) * cellHeight;
    const rx = cellWidth * .34;
    const ry = cellHeight * .34;
    group.forEach((node, i) => {
      const angle = 2 * Math.PI * i / group.length - (group.length === 2 ? Math.PI : Math.PI / 2);
      positions.set(node, group.length === 1 ? [cx, cy] : [cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry]);
    });
  });
  return { positions, radius: Math.min(cellWidth, cellHeight) * .16 };
}

export function displayEdges({ dir, E: edges }) {
  if (dir) return edges;
  const seen = new Set();
  return edges.filter(([from, to, weight]) => {
    const key = JSON.stringify([to, from, weight]);
    if (seen.has(key)) return false;
    seen.add(JSON.stringify([from, to, weight]));
    return true;
  });
}
