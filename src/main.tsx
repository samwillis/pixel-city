import { createRoot } from "react-dom/client";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Moon, Sun, X } from "lucide-react";
import "@fontsource/jersey-10/latin-400.css";
import "@fontsource/space-grotesk/500.css";
import "@fontsource/space-grotesk/700.css";
import "@fontsource/ibm-plex-mono/400.css";
import "./style.css";
import { Sea } from "./Sea";
import { draw, sample } from "./map";
import { id, post } from "./live";
import { Room } from "./Room";
const realtime = "https://neon.com/docs/realtime/overview";
function Links() {
  return (
    <nav className="resources" aria-label="Project links">
      <a href={realtime} target="_blank" rel="noopener noreferrer">
        Neon Realtime
      </a>
      <a href="https://neon.com/" target="_blank" rel="noopener noreferrer">
        neon.com
      </a>
      <a
        href="https://github.com/samwillis/pixel-city"
        target="_blank"
        rel="noopener noreferrer"
      >
        GitHub
      </a>
    </nav>
  );
}
function Home() {
  const about = useRef<HTMLDialogElement>(null);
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
        <a
          className="brand"
          href={realtime}
          target="_blank"
          rel="noopener noreferrer"
        >
          <img
            width="94"
            height="27"
            alt="Neon"
            src={
              night ? "/neon-logo-dark-mono.svg" : "/neon-logo-light-mono.svg"
            }
          />
          <span>Realtime</span>
        </a>
        <div className="homeActions">
          <button onClick={() => about.current?.showModal()}>About</button>
          <button
            aria-label="Toggle day and night"
            onClick={() => setNight(!night)}
          >
            {night ? <Sun /> : <Moon />}
          </button>
        </div>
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
      <div className="learn">
        <p>Neon Realtime uses live SQL queries to sync tiles and cursors.</p>
        <Links />
      </div>
      <dialog
        ref={about}
        className="about box"
        aria-labelledby="about-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) about.current?.close();
        }}
      >
        <article>
          <div className="section">
            <h2 id="about-title">About Pixel City</h2>
            <button
              aria-label="Close About"
              onClick={() => about.current?.close()}
            >
              <X />
            </button>
          </div>
          <p>
            Share your city link or open it in another browser. Anyone with the
            link can build, reshape rivers and erase tiles.
          </p>
          <h3>Inside Live SQL</h3>
          <p>
            A Neon Function serves the app and writes changes to Postgres. Neon
            Realtime sends updated query results to each browser. Open{" "}
            <strong>Live SQL</strong> to follow along.
          </p>
          <p>
            <strong>Tiles</strong> joins each tile to its builder. Rename
            yourself and watch every tile you placed update with one profile
            edit.
          </p>
          <p>
            <strong>Cursors</strong> joins player profiles to positions and
            tools so you can see what friends are about to build.
          </p>
          <h3>What does the timer measure?</h3>
          <p>
            Each tab times your own updates, from sending the write to receiving
            the matching change on a separate subscription. This includes
            network time.
          </p>
          <Links />
        </article>
      </dialog>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  location.pathname.startsWith("/city/") && id ? <Room /> : <Home />,
);
