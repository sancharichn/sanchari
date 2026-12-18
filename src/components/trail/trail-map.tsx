import { CHENNAI, projectPlaces, type Stamp } from "@/lib/trail-passport";

/** The places a member has been, as routes fanning out from Chennai on a contour-line map. */
export function TrailMap({ stamps }: { stamps: Stamp[] }) {
  // (Names that don't fit on the map are still listed under it.)
  const W = 640, H = 420;
  const placed = stamps.filter((s): s is Stamp & { coords: NonNullable<Stamp["coords"]> } => Boolean(s.coords));
  const unique = new Map<string, { name: string; coords: { lat: number; lng: number }; count: number }>();
  for (const s of placed) {
    const key = `${s.coords.lat.toFixed(2)},${s.coords.lng.toFixed(2)}`;
    const name = s.location.split(",")[0].trim();
    const seen = unique.get(key);
    unique.set(key, { name: seen?.name ?? name, coords: s.coords, count: (seen?.count ?? 0) + 1 });
  }
  const spots = [...unique.values()];
  const at = projectPlaces(spots.map((p) => p.coords), W, H, 56);
  const home = at(CHENNAI);

  // Place each name beside its dot, trying right, left, above and below; skip it if all collide.
  const taken: Array<{ x: number; y: number; w: number; h: number }> = [{ x: home.x - 16, y: home.y - 16, w: 90, h: 32 }];
  const hits = (r: { x: number; y: number; w: number; h: number }) => r.x < 0 || r.x + r.w > W || r.y < 0 || r.y + r.h > H || taken.some((t) => r.x < t.x + t.w && r.x + r.w > t.x && r.y < t.y + t.h && r.y + r.h > t.y);
  const labels = spots.map((p) => {
    const q = at(p.coords);
    const text = `${p.name}${p.count > 1 ? ` ×${p.count}` : ""}`;
    const w = text.length * 7 + 4, h = 16;
    const tries = [
      { box: { x: q.x + 11, y: q.y - 10, w, h }, label: { x: q.x + 12, y: q.y + 4, anchor: "start" as const } },
      { box: { x: q.x - 11 - w, y: q.y - 10, w, h }, label: { x: q.x - 12, y: q.y + 4, anchor: "end" as const } },
      { box: { x: q.x - w / 2, y: q.y - 28, w, h }, label: { x: q.x, y: q.y - 14, anchor: "middle" as const } },
      { box: { x: q.x - w / 2, y: q.y + 10, w, h }, label: { x: q.x, y: q.y + 24, anchor: "middle" as const } },
    ];
    const fit = tries.find((t) => !hits(t.box));
    if (fit) taken.push(fit.box);
    return { ...q, name: p.name, count: p.count, label: fit?.label ?? null };
  });

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Map of ${spots.length} places you've travelled to from Chennai`} className="h-auto w-full">
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} d={`M 0 ${30 + i * 46} C 160 ${10 + i * 46}, 320 ${70 + i * 46}, 640 ${26 + i * 46}`} stroke="rgba(47,93,80,.14)" fill="none" />
      ))}
      {spots.map((p, i) => {
        const q = at(p.coords);
        const mx = (home.x + q.x) / 2 + (q.y - home.y) * 0.18;
        const my = (home.y + q.y) / 2 - (q.x - home.x) * 0.18;
        return <path key={`r${i}`} d={`M ${home.x} ${home.y} Q ${mx} ${my} ${q.x} ${q.y}`} stroke="#b2402a" strokeWidth="1.8" strokeDasharray="5 6" fill="none" opacity=".8" />;
      })}
      <g>
        <circle cx={home.x} cy={home.y} r="9" fill="#2f5d50" />
        <circle cx={home.x} cy={home.y} r="15" fill="none" stroke="#2f5d50" strokeWidth="1.5" />
        <text x={home.x + 20} y={home.y + 4} fill="#2f5d50" fontSize="13" fontWeight="800">Chennai</text>
      </g>
      {labels.map((l, i) => (
        <g key={`p${i}`}>
          <circle cx={l.x} cy={l.y} r={5 + Math.min(l.count, 4)} fill="#b2402a" />
          {l.label ? (
            <text x={l.label.x} y={l.label.y} textAnchor={l.label.anchor} fill="#3a2a1c" fontSize="12" fontWeight="700">
              {l.name}{l.count > 1 ? ` ×${l.count}` : ""}
            </text>
          ) : null}
        </g>
      ))}
    </svg>
  );
}
