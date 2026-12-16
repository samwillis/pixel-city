import { Sea } from "./Sea";
import { useEffect, useState, useMemo } from "react";
import {
  Sun,
  Moon,
  Link2,
  Terminal,
  Hand,
  Eraser,
  X,
  ArrowLeft,
  Check,
  Users,
} from "lucide-react";
import { useCity, id } from "./live";
import { colors, kinds, type Player } from "./buildings";
import { art } from "./map";
import { Board, type Tool } from "./Board";
import { Inspector } from "./Inspector";
const tools: Tool[] = [...kinds, "Erase", "Move"];
function Profile({
  initial,
  save,
  close,
}: {
  initial: Player;
  save: (p: Player) => void;
  close: () => void;
}) {
  const [color, choose] = useState(initial.color);
  const [name, set] = useState(initial.name);
  return (
    <div
      className="overlay"
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
    >
      <form
        className="box profile"
        onSubmit={(e) => {
          e.preventDefault();
          save({ name: name.trim(), color });
          close();
        }}
      >
        <div className="section">
          <h2>Your builder</h2>
          <button type="button" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        <label>
          Name
          <input
            autoFocus
            maxLength={16}
            value={name}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        Flag colour
        <div className="palette">
          {colors.map((c) => (
            <button
              type="button"
              key={c}
              aria-label={c}
              style={{ background: c }}
              onClick={() => choose(c)}
            >
              {c === color && <Check />}
            </button>
          ))}
        </div>
        <button className="primary" disabled={!name.trim()}>
          Save profile
        </button>
      </form>
    </div>
  );
}
export function Room() {
  const live = useCity();
  const [tool, select] = useState<Tool>("Cottage");
  const [profile, edit] = useState(false);
  const [sql, inspect] = useState(window.innerWidth >= 1050);
  const [cursorTab, switchTab] = useState(false);
  const [pinned, pin] = useState("");
  const [copied, copy] = useState(false);
  const { city, player, status, error } = live;
  const icons = useMemo(
    () =>
      new Map(
        kinds.map((t) => [
          t,
          art(t, player.color, false, t === "Road" ? 3 : 0).toDataURL(),
        ]),
      ),
    [player.color],
  );
  useEffect(() => {
    if (city)
      localStorage.setItem("lastCity", JSON.stringify({ name: city.name, id }));
  }, [city]);
  useEffect(() => {
    function hotkey(e: KeyboardEvent) {
      if (profile || e.metaKey || e.ctrlKey) return;
      if (e.key === "Escape") select("Move");
      if (tools[+e.key - 1]) select(tools[+e.key - 1]);
    }
    window.addEventListener("keydown", hotkey);
    return () => window.removeEventListener("keydown", hotkey);
  }, [profile]);
  async function share() {
    try {
      await navigator.clipboard.writeText(location.href);
      copy(true);
      setTimeout(() => copy(false), 2500);
    } catch {
      prompt("Anyone with this link can build", location.href);
    }
  }
  return (
    <div className={"room " + (sql ? "opened" : "")}>
      <main className="stage">
        <Sea night={!!city?.night} />
        <Board live={live} tool={tool} pin={pin} />
        {status !== "live" && !error && (
          <div role="status" className="sync">
            <span className="box">Connecting to Neon…</span>
          </div>
        )}
        <header>
          <div className="city box">
            <a aria-label="Home" href="/">
              <ArrowLeft size={19} />
            </a>
            <div>
              <h2>{city?.name ?? "Pixel City"}</h2>
              <small className={status}>
                {status === "live" ? "Live" : "Connecting…"}
              </small>
            </div>
            <span title="Builders online">
              <Users size={16} />
              {live.guests.length + 1}
            </span>
          </div>
          <div className="actions">
            <button
              className="user"
              title="Edit profile"
              aria-label="Edit profile"
              onClick={() => edit(true)}
            >
              <i style={{ background: player.color }} />
              <span>{player.name}</span>
            </button>
            <button
              aria-label="Toggle day and night"
              title="Toggle day and night for everyone"
              onClick={live.toggle}
            >
              {city?.night ? <Sun /> : <Moon />}
            </button>
            <button
              className="primary"
              title="Anyone with the link can build"
              aria-label="Copy invite link"
              onClick={share}
            >
              {copied ? <Check /> : <Link2 />}
              <span>{copied ? "Copied!" : "Invite"}</span>
            </button>
            {!sql && (
              <button aria-label="Live SQL" onClick={() => inspect(true)}>
                <Terminal />
                SQL
              </button>
            )}
          </div>
        </header>
        {copied && (
          <div className="shareNote" role="status">
            Link copied · Anyone with it can build
          </div>
        )}
        {error && (
          <div className="notice box" role="alert">
            {error} <button onClick={() => location.reload()}>Reload</button>
            <button onClick={() => live.setError("")}>
              <X />
            </button>
          </div>
        )}
        <div className="dock">
          <div className="hint">
            {tool === "Move"
              ? "Drag to pan · Tap to inspect"
              : tool === "Road"
                ? "Drag to lay roads"
                : tool === "Erase"
                  ? "Tap a tile to erase"
                  : tool + " · Tap to place"}
          </div>
          <div className="tools box">
            {tools.map((t, i) => (
              <button
                key={t}
                aria-label={t}
                title={t + " (" + (i + 1) + ")"}
                disabled={status !== "live"}
                aria-pressed={tool === t}
                onClick={() => select(t)}
              >
                {t === "Erase" ? (
                  <Eraser />
                ) : t === "Move" ? (
                  <Hand />
                ) : (
                  <img alt="" src={icons.get(t)} />
                )}
                <small>{i + 1}</small>
              </button>
            ))}
          </div>
        </div>
      </main>
      {sql && (
        <Inspector
          tiles={live.tiles}
          changed={live.changed}
          times={cursorTab ? live.cursorTimes : live.times}
          sql={cursorTab ? live.cursorSql : live.sql}
          cursors={cursorTab ? live.cursors : undefined}
          connection={live.connection}
          switchTab={switchTab}
          status={live.status}
          pinned={pinned}
          inspect={inspect}
        />
      )}
      {profile && (
        <Profile
          initial={player}
          close={() => edit(false)}
          save={live.profile}
        />
      )}
    </div>
  );
}
