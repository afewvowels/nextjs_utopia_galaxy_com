"use client";

// Interactive galaxy map: pan by dragging, zoom with the wheel, pinch, or the buttons.
// Data comes from /map/systems.json and /map/galaxy.jpg, written by llm_utopia/galaxy/export_map.py.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Place = {
  id: string;
  name: string | null;
  kind: string;
  x: number;
  y: number;
  r: number;
  region: "rim" | "tidal band" | "core";
  grid: string;
  arm: number | null;
};

type Data = {
  meta: { extent_ly: number; grid_ly: number; grid_n: number; image: string };
  places: Place[];
};

type View = { cx: number; cy: number; scale: number }; // centre in light-years, pixels per light-year

const REGION_COLOR: Record<Place["region"], string> = {
  rim: "#c8deff",
  "tidal band": "#f0c496",
  core: "#ff9f7d",
};

const KIND_COLOR: Record<string, string> = {
  legend: "#ffd678",
  gate: "#78c8ff",
  "rim world": "#bee6ff",
  "sparse world": "#a0dcaa",
  "feral world": "#ff966e",
  boomtown: "#ff6ea0",
};

const KIND_LABEL: Record<string, string> = {
  system: "Charted system",
  legend: "Legend",
  gate: "Gate",
  "rim world": "Rim world",
  "sparse world": "Sparse world",
  "feral world": "Feral world",
  boomtown: "Boomtown",
};

function label(p: Place) {
  return p.name ?? p.id;
}

export default function GalaxyMap() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const viewRef = useRef<View>({ cx: 0, cy: 0, scale: 0.01 });
  const fitRef = useRef(0.01);
  const sizeRef = useRef({ w: 800, h: 600 });
  const frame = useRef(0);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<{ moved: number } | null>(null);
  const pinch = useRef<{ dist: number } | null>(null);
  const anim = useRef(0);

  const [data, setData] = useState<Data | null>(null);
  const [imgReady, setImgReady] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [hover, setHover] = useState<Place | null>(null);
  const [selected, setSelected] = useState<Place | null>(null);
  const [query, setQuery] = useState("");
  const [zoomText, setZoomText] = useState("1.0×");

  const stateRef = useRef({ showGrid, showLabels, hover, selected });
  stateRef.current = { showGrid, showLabels, hover, selected };

  // Load data and image
  useEffect(() => {
    fetch("/map/systems.json")
      .then((r) => r.json())
      .then((d: Data) => {
        setData(d);
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
          imgRef.current = img;
          setImgReady(true);
        };
        img.src = `/map/${d.meta.image}`;
      });
  }, []);

  const extent = data?.meta.extent_ly ?? 60000;

  const toScreen = (x: number, y: number) => {
    const v = viewRef.current;
    const { w, h } = sizeRef.current;
    return [w / 2 + (x - v.cx) * v.scale, h / 2 - (y - v.cy) * v.scale] as const;
  };
  const toWorld = (sx: number, sy: number) => {
    const v = viewRef.current;
    const { w, h } = sizeRef.current;
    return [v.cx + (sx - w / 2) / v.scale, v.cy - (sy - h / 2) / v.scale] as const;
  };

  const draw = useCallback(() => {
    frame.current = 0;
    const canvas = canvasRef.current;
    if (!canvas || !data) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const { w, h } = sizeRef.current;
    const v = viewRef.current;
    const zoom = v.scale / fitRef.current;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#07080d";
    ctx.fillRect(0, 0, w, h);

    // Galaxy image
    const img = imgRef.current;
    if (img) {
      const [x0, y0] = toScreen(-extent, extent);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, x0, y0, 2 * extent * v.scale, 2 * extent * v.scale);
    }

    // Sector grid
    const { grid_ly, grid_n } = data.meta;
    if (stateRef.current.showGrid) {
      const half = (grid_n * grid_ly) / 2;
      ctx.strokeStyle = "rgba(120,135,170,0.22)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i <= grid_n; i++) {
        const [gx] = toScreen(-half + i * grid_ly, 0);
        const [, gy] = toScreen(0, half - i * grid_ly);
        ctx.moveTo(Math.round(gx) + 0.5, 0);
        ctx.lineTo(Math.round(gx) + 0.5, h);
        ctx.moveTo(0, Math.round(gy) + 0.5);
        ctx.lineTo(w, Math.round(gy) + 0.5);
      }
      ctx.stroke();
      ctx.font = "11px ui-monospace, 'Courier New', monospace";
      ctx.fillStyle = "rgba(170,180,205,0.75)";
      ctx.textBaseline = "top";
      for (let i = 0; i < grid_n; i++) {
        const [cx] = toScreen(-half + (i + 0.5) * grid_ly, 0);
        const [, cy] = toScreen(0, half - (i + 0.5) * grid_ly);
        if (cx > 12 && cx < w - 12) ctx.fillText(String.fromCharCode(65 + i), cx - 3, 6);
        if (cy > 22 && cy < h - 12) ctx.fillText(String(i + 1), 6, cy - 5);
      }
    }

    // Places
    const dot = Math.min(3.2, 1.1 + zoom * 0.25);
    const hoverP = stateRef.current.hover;
    const selP = stateRef.current.selected;
    const visible: { p: Place; sx: number; sy: number }[] = [];
    for (const p of data.places) {
      const [sx, sy] = toScreen(p.x, p.y);
      if (sx < -40 || sy < -40 || sx > w + 40 || sy > h + 40) continue;
      visible.push({ p, sx, sy });
      if (p.kind === "system") {
        ctx.fillStyle = REGION_COLOR[p.region];
        ctx.beginPath();
        ctx.arc(sx, sy, dot, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (const { p, sx, sy } of visible) {
      if (p.kind === "system") continue;
      ctx.strokeStyle = KIND_COLOR[p.kind] ?? "#fff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (p.kind === "gate") ctx.rect(sx - dot * 2, sy - dot * 2, dot * 4, dot * 4);
      else ctx.arc(sx, sy, dot * 2.2, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const p of [hoverP, selP]) {
      if (!p) continue;
      const [sx, sy] = toScreen(p.x, p.y);
      ctx.strokeStyle = p === selP ? "#e0814f" : "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, dot * 3.4 + 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Labels: story worlds and the selection always; systems once zoomed in. No overlaps.
    if (stateRef.current.showLabels) {
      const boxes: [number, number, number, number][] = [];
      const free = (b: [number, number, number, number]) =>
        !boxes.some((o) => !(b[2] < o[0] || b[0] > o[2] || b[3] < o[1] || b[1] > o[3]));
      const order = visible
        .filter(({ p }) => p.kind !== "system" || zoom >= 2.2 || p === selP || p === hoverP)
        .sort((a, b) => rank(a.p) - rank(b.p));
      function rank(p: Place) {
        if (p === selP) return 0;
        if (p === hoverP) return 1;
        if (p.kind === "legend") return 2;
        if (p.kind !== "system") return 3;
        return 4;
      }
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";
      for (const { p, sx, sy } of order) {
        const story = p.kind !== "system";
        ctx.font = story ? "bold 13px system-ui, sans-serif" : "11.5px system-ui, sans-serif";
        const text = label(p);
        const tw = ctx.measureText(text).width;
        const gap = story ? dot * 2.2 + 5 : dot + 4;
        const spots: [number, number][] = [
          [sx + gap, sy],
          [sx - gap - tw, sy],
          [sx - tw / 2, sy - gap - 7],
          [sx - tw / 2, sy + gap + 7],
        ];
        for (const [lx, ly] of spots) {
          const box: [number, number, number, number] = [lx - 2, ly - 8, lx + tw + 2, ly + 8];
          if (free(box)) {
            boxes.push(box);
            ctx.lineWidth = 3;
            ctx.strokeStyle = "rgba(6,7,12,0.9)";
            ctx.strokeText(text, lx, ly);
            ctx.fillStyle = story ? KIND_COLOR[p.kind] ?? "#fff" : REGION_COLOR[p.region];
            ctx.fillText(text, lx, ly);
            break;
          }
        }
      }
    }
    setZoomText(`${zoom.toFixed(1)}×`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, extent]);

  const redraw = useCallback(() => {
    if (!frame.current) frame.current = requestAnimationFrame(draw);
  }, [draw]);

  // Size the canvas to its box, fit the galaxy on first layout
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    let first = true;
    const ro = new ResizeObserver(() => {
      const dpr = window.devicePixelRatio || 1;
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      sizeRef.current = { w, h };
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      const fit = (Math.min(w, h) / (2 * extent)) * 1.02;
      if (first) {
        viewRef.current = { cx: 0, cy: 0, scale: fit };
        first = false;
      } else {
        viewRef.current.scale *= fit / fitRef.current;
      }
      fitRef.current = fit;
      redraw();
    });
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [extent, redraw]);

  useEffect(() => {
    redraw();
  }, [data, imgReady, showGrid, showLabels, hover, selected, redraw]);

  const clampScale = (s: number) => Math.min(Math.max(s, fitRef.current * 0.7), fitRef.current * 14);

  const zoomAt = (sx: number, sy: number, factor: number) => {
    const [wx, wy] = toWorld(sx, sy);
    const v = viewRef.current;
    const scale = clampScale(v.scale * factor);
    const { w, h } = sizeRef.current;
    viewRef.current = { scale, cx: wx - (sx - w / 2) / scale, cy: wy + (sy - h / 2) / scale };
    redraw();
  };

  const flyTo = (p: Place, targetZoom = 7) => {
    cancelAnimationFrame(anim.current);
    const start = { ...viewRef.current };
    const end = { cx: p.x, cy: p.y, scale: clampScale(Math.max(start.scale, fitRef.current * targetZoom)) };
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 700);
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      const ls = Math.log(start.scale) + (Math.log(end.scale) - Math.log(start.scale)) * e;
      viewRef.current = { cx: start.cx + (end.cx - start.cx) * e, cy: start.cy + (end.cy - start.cy) * e, scale: Math.exp(ls) };
      redraw();
      if (k < 1) anim.current = requestAnimationFrame(step);
    };
    anim.current = requestAnimationFrame(step);
  };

  const reset = () => {
    cancelAnimationFrame(anim.current);
    viewRef.current = { cx: 0, cy: 0, scale: fitRef.current };
    redraw();
  };

  const nearest = (sx: number, sy: number) => {
    if (!data) return null;
    let best: Place | null = null;
    let bestD = 12;
    for (const p of data.places) {
      const [px, py] = toScreen(p.x, p.y);
      const d = Math.hypot(px - sx, py - sy) - (p.kind === "system" ? 0 : 4);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  };

  // Pointer handling: drag to pan, pinch to zoom, hover to inspect, click to select
  const local = (e: React.PointerEvent | React.WheelEvent) => {
    const r = canvasRef.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    cancelAnimationFrame(anim.current);
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    const [x, y] = local(e);
    pointers.current.set(e.pointerId, { x, y });
    if (pointers.current.size === 1) drag.current = { moved: 0 };
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y) };
      drag.current = null;
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const [x, y] = local(e);
    const prev = pointers.current.get(e.pointerId);
    if (!prev) {
      if (e.pointerType === "mouse") setHover(nearest(x, y));
      return;
    }
    pointers.current.set(e.pointerId, { x, y });
    if (pinch.current && pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, dist / pinch.current.dist);
      pinch.current.dist = dist;
      return;
    }
    if (drag.current) {
      const dx = x - prev.x;
      const dy = y - prev.y;
      drag.current.moved += Math.abs(dx) + Math.abs(dy);
      const v = viewRef.current;
      v.cx -= dx / v.scale;
      v.cy += dy / v.scale;
      redraw();
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const [x, y] = local(e);
    if (drag.current && drag.current.moved < 5) setSelected(nearest(x, y));
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (pointers.current.size === 0) drag.current = null;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = canvas.getBoundingClientRect();
      zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0015));
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [redraw]);

  const matches = useMemo(() => {
    if (!data || query.trim().length < 2) return [];
    const q = query.trim().toLowerCase();
    return data.places
      .filter((p) => label(p).toLowerCase().includes(q) || p.id.toLowerCase().startsWith(q))
      .sort((a, b) => Number(!label(a).toLowerCase().startsWith(q)) - Number(!label(b).toLowerCase().startsWith(q)))
      .slice(0, 8);
  }, [data, query]);

  const counts = useMemo(() => {
    if (!data) return null;
    return {
      systems: data.places.filter((p) => p.kind === "system").length,
      story: data.places.filter((p) => p.kind !== "system").length,
    };
  }, [data]);

  return (
    <div className="gmap">
      <div className="gmap-toolbar">
        <div className="gmap-search">
          <input
            type="search"
            placeholder="Find a system…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && matches[0]) {
                setSelected(matches[0]);
                flyTo(matches[0]);
                setQuery("");
              }
            }}
            aria-label="Find a system by name or ID"
          />
          {matches.length > 0 && (
            <ul className="gmap-results">
              {matches.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelected(p);
                      flyTo(p);
                      setQuery("");
                    }}
                  >
                    <span>{label(p)}</span>
                    <span className="gmap-muted">{p.grid}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="gmap-buttons">
          <button type="button" onClick={() => zoomAt(sizeRef.current.w / 2, sizeRef.current.h / 2, 1.6)} aria-label="Zoom in">
            +
          </button>
          <button type="button" onClick={() => zoomAt(sizeRef.current.w / 2, sizeRef.current.h / 2, 1 / 1.6)} aria-label="Zoom out">
            −
          </button>
          <button type="button" onClick={reset}>
            Reset
          </button>
          <span className="gmap-zoom">{zoomText}</span>
          <label>
            <input type="checkbox" checked={showGrid} onChange={(e) => setShowGrid(e.target.checked)} /> Grid
          </label>
          <label>
            <input type="checkbox" checked={showLabels} onChange={(e) => setShowLabels(e.target.checked)} /> Names
          </label>
        </div>
      </div>

      <div className="gmap-stage" ref={wrapRef}>
        <canvas
          ref={canvasRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onPointerLeave={() => setHover(null)}
          aria-label="Galaxy map. Drag to pan, scroll or pinch to zoom."
          role="img"
        />
        {!imgReady && <p className="gmap-loading">Charting the galaxy…</p>}

        <div className="gmap-legend">
          <span><i style={{ background: REGION_COLOR.rim }} /> Rim</span>
          <span><i style={{ background: REGION_COLOR["tidal band"] }} /> Tidal band</span>
          <span><i style={{ background: REGION_COLOR.core }} /> Core</span>
          {counts && (
            <span className="gmap-muted">
              {counts.systems.toLocaleString()} charted systems · {counts.story} story worlds
            </span>
          )}
        </div>

        {(selected || hover) && (
          <aside className="gmap-card">
            {(() => {
              const p = selected ?? hover!;
              return (
                <>
                  <p className="gmap-kind" style={{ color: p.kind === "system" ? REGION_COLOR[p.region] : KIND_COLOR[p.kind] }}>
                    {KIND_LABEL[p.kind] ?? p.kind}
                  </p>
                  <h2>{label(p)}</h2>
                  <dl>
                    <dt>Sector</dt>
                    <dd>{p.grid}</dd>
                    <dt>Region</dt>
                    <dd>{p.region}</dd>
                    <dt>Arm</dt>
                    <dd>{p.arm ?? "Central disc"}</dd>
                    <dt>From core</dt>
                    <dd>{p.r.toLocaleString()} ly</dd>
                    <dt>ID</dt>
                    <dd className="gmap-mono">{p.id}</dd>
                  </dl>
                  {selected && (
                    <button type="button" className="gmap-close" onClick={() => setSelected(null)} aria-label="Close">
                      ×
                    </button>
                  )}
                </>
              );
            })()}
          </aside>
        )}
      </div>
      <p className="gmap-help">Drag to pan · scroll or pinch to zoom · names appear as you zoom in · click a star for details</p>
    </div>
  );
}
