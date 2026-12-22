export const med = (l, q = .5) => { if (!l.length) return 0; const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * q))]; };
export const corta = (x, a, b) => x < a ? a : x > b ? b : x;
export const suave = (a, b, x) => { x = corta((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
