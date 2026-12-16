import { GREEN, scent } from "@/lib/artwork";
export { default as InternetArt } from "./InternetArt";
export { default as ConversationArt } from "./ConversationArt";
export { default as ForestArt } from "./ForestArt";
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
    <g fill="var(--fg)">
      {nodes.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={size} height={size} />
      ))}
    </g>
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
        <path d={lines.join("")} stroke="var(--fg)" strokeWidth={3} />
        <path d={scent.green.join("")} stroke="#00FF30" strokeWidth={4} />
      </g>
    </Stage>
  );
}
