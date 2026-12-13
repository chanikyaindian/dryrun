// Keep the last part of each step still so the new value can be read.
export function traceTiming(speed) {
  return { duration: Math.min(420, Math.round(speed * .68)), easing: 'cubic-bezier(.32,0,.18,1)' };
}

// Displace the two values in opposite directions. The index rail stays put.
// Only transform is animated, so intermediate frames need no layout reads.
export function crossing(dx, dy = 0) {
  const lift = Math.min(28, Math.abs(dx) * .28) * Math.sign(dx);
  return [0, .25, .5, .75, 1].map(t => ({
    transform: `translate(${dx * (1 - t)}px,${dy * (1 - t) - lift * (t === 1 ? 0 : Math.sin(Math.PI * t))}px)`,
    offset: t,
  }));
}
