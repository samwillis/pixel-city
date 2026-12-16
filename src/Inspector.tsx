import { X, Activity, Database, MousePointer2, Layers } from "lucide-react";
import { key, natureColor } from "./buildings";
import type { Live } from "./Board";
import { memo } from "react";
type Props = Pick<Live, "tiles" | "times" | "sql" | "status" | "changed"> & {
  cursors?: Live["cursors"];
  connection: string;
  switchTab: (cursors: boolean) => void;
  pinned: string;
  inspect: (open: boolean) => void;
};
export const Inspector = memo(function Inspector({
  cursors,
  connection,
  switchTab,
  tiles,
  times,
  sql,
  status,
  changed,
  pinned,
  inspect,
}: Props) {
  const count = cursors?.length ?? tiles.length;
  const flashes = new Set(changed);
  const rows = (cursors ? [] : tiles)
    .slice()
    .sort((a, b) => Number(key(b) === pinned) - Number(key(a) === pinned));
  const peak = Math.max(10, ...times);
  return (
    <aside className="inspector">
      <div className="section">
        <strong>
          <Database size={17} />
          Neon Realtime
        </strong>
        <button aria-label="Close SQL" onClick={() => inspect(false)}>
          <X />
        </button>
      </div>
      <div className="metric">
        <span>
          <Activity size={16} />
          Write → live query
        </span>
        <b data-testid="latency">{times.at(-1) ?? "—"} ms</b>
        <svg viewBox="0 0 120 30">
          <polyline
            stroke="#5ff4af"
            strokeWidth="2"
            fill="none"
            points={times
              .map((t, i) =>
                [116 - 4 * (times.length - 1 - i), 28 - (t / peak) * 25].join(
                  ",",
                ),
              )
              .join(" ")}
          />
        </svg>
      </div>
      <div className="section">
        <strong>Live SQL</strong>
        <small className={status}>{status}</small>
      </div>
      <pre>
        {sql
          .split(/(SELECT|FROM|JOIN|ON|WHERE|\$1)/g)
          .map((s, i) => (i % 2 ? <em key={i}>{s}</em> : s))}
      </pre>
      <div className="section">
        <strong>Query results</strong>
        <span>
          {count} {count === 1 ? "row" : "rows"}
        </span>
      </div>
      <div className="results" key={cursors ? "cursors" : "tiles"}>
        {cursors ? (
          <table className="cursors">
            <thead>
              <tr>
                {["name", "color", "x", "y", "tool"].map((c) => (
                  <th key={c}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {cursors
                .slice()
                .sort((a, b) => a.connection.localeCompare(b.connection))
                .map((g) => (
                  <tr
                    key={g.connection}
                    className={g.connection === connection ? "pinned" : ""}
                  >
                    <td title={g.name}>
                      {g.name}
                      {g.connection === connection ? " · you" : ""}
                    </td>
                    <td>
                      <i style={{ background: g.color }} />
                      {g.color}
                    </td>
                    {[g.x, g.y].map((n, i) => (
                      <td className="pulse" key={i + ":" + n}>
                        {n === -1 ? "—" : n.toFixed(2)}
                      </td>
                    ))}
                    <td title={g.tool ?? ""} key={g.tool} className="pulse">
                      {g.tool ?? "—"}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        ) : (
          <>
            <table>
              <thead>
                <tr>
                  {["x", "y", "building", "name", "color"].map((c) => (
                    <th key={c}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((t) => (
                  <tr
                    data-generated={t.color === natureColor}
                    key={key(t) + t.edit_id + t.color + t.name}
                    className={
                      (flashes.has(key(t)) ? "flash " : "") +
                      (key(t) === pinned ? "pinned" : "")
                    }
                  >
                    <td>{t.x}</td>
                    <td>{t.y}</td>
                    <td>{t.building}</td>
                    <td title={t.name}>{t.name}</td>
                    <td>
                      <i style={{ background: t.color }} />
                      {t.color}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && <p>Place a tile to see the joined row.</p>}
          </>
        )}
      </div>
      <footer>
        {cursors
          ? "Your cursor writes are timed on a separate subscriber. Coordinates are in tiles. Dashes mean off the board."
          : "Timing measures your placements from write to receipt by a separate subscriber. Edit IDs are hidden."}
      </footer>
      <div className="tabs" role="tablist" aria-label="Live queries">
        <button
          role="tab"
          aria-selected={!cursors}
          onClick={() => switchTab(false)}
        >
          <Layers />
          Tiles
        </button>
        <button
          role="tab"
          aria-selected={!!cursors}
          onClick={() => switchTab(true)}
        >
          <MousePointer2 />
          Cursors
        </button>
      </div>
    </aside>
  );
});
