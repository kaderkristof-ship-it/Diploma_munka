import { GREEN, conversation, forest, internet, scent } from "@/lib/artwork";
import GrowingNetwork from "./GrowingNetwork";
import styles from "./Artwork.module.css";

/** Közös 1920×1080-as rajzlap: a terv koordinátáival rajzolunk, a böngésző skáláz. */
function Stage({ children }: { children: React.ReactNode }) {
  return (
    <svg className={styles.stage} viewBox="0 0 1920 1080" fill="none" aria-hidden="true">
      {children}
    </svg>
  );
}

function Squares({ nodes, size }: { nodes: [number, number][]; size: number }) {
  return (
    <g fill="#000">
      {nodes.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={size} height={size} />
      ))}
    </g>
  );
}

export function InternetArt() {
  const { links } = internet;
  return (
    <Stage>
      <g transform={`translate(${links.x} ${links.y})`} fill={GREEN}>
        {links.paths.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <Squares nodes={internet.nodes} size={internet.nodeSize} />
    </Stage>
  );
}

const RINGS = 15;

export function ConversationArt() {
  return (
    <Stage>
      {conversation.map((g, gi) => {
        const [ox, oy, ow, oh] = g.outer;
        const [ix, iy, iw, ih] = g.inner;
        return (
          <g key={gi}>
            {Array.from({ length: RINGS }, (_, k) => {
              const t = k / (RINGS - 1); // 0 = legbelső, 1 = külső
              const x = ix + (ox - ix) * t;
              const y = iy + (oy - iy) * t;
              const sx = (iw + (ow - iw) * t) / ow;
              const sy = (ih + (oh - ih) * t) / oh;
              const green = Math.round(255 * t).toString(16).padStart(2, "0");
              const blue = Math.round(42 * t).toString(16).padStart(2, "0");
              return (
                <path
                  key={k}
                  d={g.d}
                  transform={`translate(${x} ${y}) scale(${sx} ${sy})`}
                  stroke={`#00${green}${blue}`}
                  // a vastagság a terv szerint 9 → 1 px; a skálázást kiegyenlítjük
                  strokeWidth={(9 - 8 * t) / ((sx + sy) / 2)}
                />
              );
            })}
          </g>
        );
      })}
    </Stage>
  );
}

export function ForestArt() {
  const { blob } = forest;
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  return (
    <>
      <div
        className={styles.forestNetwork}
        style={{
          left: pct(blob.x, 1920),
          top: pct(blob.y, 1080),
          width: pct(blob.w, 1920),
          height: pct(blob.h, 1080),
        }}
      >
        <GrowingNetwork className={styles.forestCanvas} color={GREEN} />
      </div>
      <Stage>
        <Squares nodes={forest.nodes} size={forest.nodeSize} />
      </Stage>
    </>
  );
}

export function ScentArt() {
  const lines: string[] = [];
  for (const col of scent.columns) {
    for (let r = 0; r < scent.rows; r++) {
      const [x1, x2] = r % 2 === 0 ? col.a : col.b;
      const y = col.y0 + r * scent.rowStep;
      lines.push(`M${x1} ${y.toFixed(2)}H${x2}`);
    }
  }
  return (
    <Stage>
      <g transform={`translate(${scent.x} ${scent.y})`}>
        <path d={lines.join("")} stroke="#000" strokeWidth={3} />
        <path d={scent.green.join("")} stroke="#00FF30" strokeWidth={4} />
      </g>
    </Stage>
  );
}
