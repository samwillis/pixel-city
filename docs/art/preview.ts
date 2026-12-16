import "@fontsource/jersey-10/latin-400.css";
import { shortcuts } from "../../src/buildings";
import { sprite } from "../../src/sprites";
for (const scale of [5, 2, 1]) {
  const row = document.createElement(scale === 5 ? "main" : "aside");
  document.body.append(row);
  if (scale !== 5) row.innerHTML = "<strong>" + 64 * scale + " px</strong>";
  for (const [i, k] of shortcuts.slice(0, 3).entries()) {
    const el = document.createElement("section");
    const canvas = sprite(k, ["#ff4077", "#ffad16", "#b675ff"][i]);
    canvas.style.width = 64 * scale + "px";
    el.append(canvas);
    if (scale === 5) el.insertAdjacentHTML("beforeend", "<h2>" + k + "</h2>");
    row.append(el);
  }
}
