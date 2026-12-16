import { createRoot } from "react-dom/client";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Moon, Sun } from "lucide-react";
import "@fontsource/pixelify-sans/700.css";
import "@fontsource/space-grotesk/500.css";
import "@fontsource/space-grotesk/700.css";
import "@fontsource/ibm-plex-mono/400.css";
import "./style.css";
import { Sea } from "./Sea";
import { draw, sample } from "./map";
import { id, post } from "./live";
import { Room } from "./Room";
function Home() {
  const [night, setNight] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ref = useRef<HTMLCanvasElement>(null);
  const last = JSON.parse(localStorage.getItem("lastCity") || "null");
  useEffect(
    () =>
      draw(ref.current!.getContext("2d")!, 7, sample, night, 1, {
        x: 224,
        y: 122,
      }),
    [night],
  );
  return (
    <div className={"home " + (night ? "night" : "")}>
      <Sea night={night} sky />
      <header>
        <div className="brand">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
            <path
              d="M3 20V4Q3 3 4 3H20Q21 3 21 4V19L12 11V20H3Z"
              stroke="currentColor"
              strokeWidth="3.7"
              strokeLinejoin="round"
            />
          </svg>
          Neon Realtime
        </div>
        <button
          aria-label="Toggle day and night"
          onClick={() => setNight(!night)}
        >
          {night ? <Sun /> : <Moon />}
        </button>
      </header>
      <div className="intro">
        <h1>Pixel City</h1>
        <p>Build a city together, one tile at a time.</p>
      </div>
      <canvas width="448" height="244" ref={ref} className="island" />
      <div className="entry">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              const { id } = await post("create", {
                name: new FormData(e.currentTarget).get("name"),
              });
              location.href = "/city/" + id;
            } catch (e) {
              setBusy(false);
              setError((e as Error).message);
            }
          }}
        >
          <input
            aria-label="City name"
            placeholder="Name your city"
            name="name"
            maxLength={32}
          />
          <button className="primary" disabled={busy}>
            {busy ? "Creating…" : "Create city"} <ArrowRight size={19} />
          </button>
        </form>
        {error ? (
          <p role="alert">{error}</p>
        ) : last ? (
          <a href={"/city/" + last.id}>Return to {last.name} →</a>
        ) : (
          <small>Share the link to invite other builders.</small>
        )}
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  location.pathname.startsWith("/city/") && id ? <Room /> : <Home />,
);
