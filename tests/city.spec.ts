import { test, expect, type Page } from "@playwright/test";
import { pool } from "../backend/pool";
const created: string[] = [];
test.afterEach(async () => {
  for (const id of created.splice(0))
    await pool.query(
      "delete from cities where id=$1 and name='Playwright City'",
      [id],
    );
});
test.afterAll(async () => {
  await pool.end();
});
async function create(page: Page) {
  await page.goto("/");
  await page.getByLabel("City name").fill("Playwright City");
  await page.getByRole("button", { name: "Create city" }).click();
  await page.waitForURL("**/city/*");
  created.push(page.url().split("/").pop()!);
  await expect(page.locator(".city .live")).toBeVisible();
}
const click = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();
const showTiles = (p: Page) => p.getByRole("tab", { name: "Tiles" }).click();
const expectCursors = (p: Page) =>
  expect(p.getByRole("tab", { name: "Cursors", selected: true })).toBeVisible();
const rows = (p: Page) => p.locator('tbody tr:not([data-generated="true"])');
const build = (p: Page, dx = 0, dy = 0) =>
  p.locator(".board").click({ position: { x: 436 + dx, y: 402 + dy } });
test("two builders share one joined result, with independent rooms", async ({
  page: a,
  browser,
}) => {
  await create(a);
  const b = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await b.goto(a.url());
  await Promise.all([showTiles(a), showTiles(b)]);
  await expect(b.locator(".city .live")).toBeVisible();
  await expect(a.locator(".city span")).toHaveText("2");
  await build(a);
  await expect(rows(b)).toHaveCount(1);
  await expect(a.getByTestId("latency")).toHaveText(/^[0-9]+ ms$/);
  await expect(b.getByTestId("latency")).toHaveText("— ms");
  await expect(b.locator(".pointer")).toBeVisible();
  await click(b, "Café");
  await build(b, 32, 16);
  await expect(rows(a)).toHaveCount(2);
  await click(a, "Edit profile");
  await a.getByLabel("Name", { exact: true }).fill("Sam");
  await click(a, "#ff4976");
  await click(a, "Save profile");
  await expect(rows(b).filter({ hasText: "Cottage" })).toContainText("Sam");
  await expect(rows(b).filter({ hasText: "Café" })).not.toContainText("Sam");
  await click(a, "Toggle day and night");
  await expect(b.locator(".actions .lucide-sun")).toBeVisible();
  await b.reload();
  await showTiles(b);
  await expect(rows(b)).toHaveCount(2);
  await click(b, "Erase");
  await build(b);
  await expect(rows(a)).toHaveCount(1);
  await create(a);
  await showTiles(a);
  await expect(rows(a)).toHaveCount(0);
  await build(a);
  await expect(rows(a)).toContainText("Cottage");
  await expect(rows(b)).toContainText("Café");
  await b.close();
});
test("touch and compact SQL inspector", async ({ browser }) => {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  await create(p);
  await p.locator(".board").tap({ position: { x: 195, y: 424 } });
  await click(p, "Live SQL");
  await expectCursors(p);
  await expect(p.locator("pre")).toContainText("FROM presence");
  await p.getByRole("tab", { name: "Tiles" }).tap();
  await expect(rows(p)).toHaveCount(1);
  await expect(p.getByTestId("latency")).toHaveText(/^\d+ ms$/);
  await expect(p.getByText("JOIN", { exact: true })).toBeVisible();
  await expect(p.locator("pre")).toContainText("FROM tiles");
  await click(p, "Close SQL");
  await p.getByRole("button", { name: "Build catalogue" }).tap();
  const picker = p.getByRole("dialog");
  for (const [group, name] of [
    ["Business", "Headquarters"],
    ["Industry", "Power plant"],
  ]) {
    await picker.getByRole("button", { name: group }).tap();
    await expect(picker.getByRole("button", { name })).toBeInViewport();
  }
  await picker.getByRole("button", { name: "Nature" }).tap();
  await picker.getByRole("button", { name: "Pond" }).tap();
  await expect(p.locator(".hint")).toContainText("Pond");
  await click(p, "Zoom in");
  await click(p, "Reset view");
  await p.close();
});
test("eight simultaneous clients and a full 36 by 36 board", async ({
  page,
  browser,
}) => {
  await create(page);
  const others = await Promise.all(
    Array.from({ length: 7 }, () =>
      browser.newPage({ viewport: { width: 1280, height: 800 } }),
    ),
  );
  const all = [page, ...others];
  try {
    await Promise.all(others.map((p) => p.goto(page.url())));
    await Promise.all(
      all.map((p) => expect(p.locator(".city .live")).toBeVisible()),
    );
    await Promise.all(all.map(showTiles));
    await expect(page.locator(".city span")).toHaveText("8");
    await Promise.all(all.map((p, i) => build(p, 32 * (i - 4), 16 * (i - 4))));
    await Promise.all(all.map((p) => expect(rows(p)).toHaveCount(8)));
    await pool.query(
      `insert into tiles(city_id,x,y,building,player_id,edit_id)
 select city_id,x,y,'Tree',id,gen_random_uuid()
 from (select city_id,id from players where city_id=$1 and guest <> '__nature__' limit 1) p
 cross join generate_series(0,35) x cross join generate_series(0,35) y
 on conflict do nothing`,
      [created[0]],
    );
    await Promise.all(
      all.map((p) => expect(p.locator("tbody tr")).toHaveCount(1296)),
    );
    await click(page, "Apartments");
    await build(page);
    await expect(rows(others[0]).first()).toHaveClass(/pinned/);
    await expect(rows(others[0]).filter({ hasText: "Apartments" })).toHaveCount(
      1,
    );
  } finally {
    await Promise.all(others.map((p) => p.close()));
  }
});
test("road drag fills skipped cells and edits persist through reconnect", async ({
  page,
}) => {
  await create(page);
  await showTiles(page);
  await click(page, "Road");
  const board = await page.locator(".board").boundingBox();
  const x = board!.width / 2,
    y = board!.height / 2 + 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 128, y + 64, { steps: 1 });
  await page.mouse.up();
  await expect(rows(page)).toHaveCount(5);
  await page.reload();
  await expectCursors(page);
  await showTiles(page);
  await expect(rows(page)).toHaveCount(5);
  await expect(page.getByTestId("latency")).toHaveText("— ms");
});
test("cursor SQL, fractional positions and separate timing history", async ({
  page,
}) => {
  await create(page);
  const tab = (name: string) => page.getByRole("tab", { name }).click();
  await expectCursors(page);
  await expect(page.locator("pre")).toContainText("FROM presence");
  await expect(rows(page)).toHaveCount(1);
  const center = await page
    .locator(".board")
    .evaluate((el) => Math.round(el.clientWidth / 2));
  const movement = page.waitForRequest(
    (r) => r.url().endsWith("/cursor") && r.method() === "POST",
  );
  await page.mouse.move(center + 8, 402);
  const request = await movement;
  expect(new URL(request.url()).hostname).toMatch(/\.aws\.neon\.tech$/);
  expect(new URL(request.url()).search).toBe("");
  expect(request.headers()["content-type"]).toMatch(/^text\/plain/);

  await expect(page.locator(".cursors td").nth(2)).toHaveText("18.13");
  await expect(page.getByTestId("latency")).toHaveText(/^\d+ ms$/);
  await page.mouse.move(center + 16, 402);
  await expect(page.locator(".cursors td").nth(2)).toHaveText("18.25");
  const history = page.locator(".metric polyline");
  await expect(history).toHaveAttribute("points", /.+ .+/);
  const points = await history.getAttribute("points");
  await page.waitForResponse(
    (res) => res.url().endsWith("/cursor") && res.ok(),
    { timeout: 12000 },
  );
  await page.waitForTimeout(300);
  expect(await history.getAttribute("points")).toBe(points);
  await tab("Tiles");
  await expect(page.getByTestId("latency")).toHaveText("— ms");
  await expect(rows(page)).toHaveCount(0);
  await build(page);
  await expect(rows(page)).toHaveCount(1);
  await tab("Cursors");
  await expect(page.getByTestId("latency")).toHaveText(/^\d+ ms$/);
});
test("catalogue selection previews remotely without creating a tile", async ({
  page,
  browser,
}) => {
  await create(page);
  const other = await browser.newPage({
    viewport: { width: 1280, height: 800 },
  });
  try {
    await other.goto(page.url());
    await showTiles(other);
    await expect(other.locator(".city .live")).toBeVisible();
    await click(page, "Build catalogue");
    const dialog = page.getByRole("dialog");
    await expect(dialog.locator(".choices button")).toHaveCount(50);
    for (const [group, name] of [
      ["Business", "Office tower"],
      ["Industry", "Factory"],
    ]) {
      await dialog.getByRole("button", { name: group }).click();
      await expect(dialog.locator(".choices button")).toHaveCount(6);
      await dialog.getByRole("button", { name }).click();
      await page.mouse.move(436, 402);
      await expect(other.locator(".ghost")).toHaveAttribute(
        "aria-label",
        new RegExp("previewing " + name),
      );
      await build(page);
      await expect(rows(other)).toContainText(name);
      await click(page, "Erase");
      await build(page);
      await expect(rows(other)).toHaveCount(0);
      await click(page, "Build catalogue");
    }
    await dialog.getByRole("button", { name: "Landmarks" }).click();
    await expect(dialog.locator(".choices button")).toHaveCount(6);
    await dialog.getByRole("button", { name: "Windmill" }).click();
    await page.mouse.move(436, 402);
    const ghost = other.locator(".ghost");
    await expect(ghost).toHaveAttribute("aria-label", /previewing Windmill/);
    await expect(ghost).toBeVisible();
    await expect(rows(other)).toHaveCount(0);
    await other.getByRole("tab", { name: "Cursors" }).click();
    await expect(rows(other).filter({ hasText: "Windmill" })).toHaveCount(1);
    await page.keyboard.press("1");
    await expect(ghost).toHaveAttribute("aria-label", /previewing Cottage/);
    await page.keyboard.press("Escape");
    await expect(ghost).toHaveCount(0);
    await page.keyboard.press("b");
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Castle" })
      .click();
    await page.mouse.move(436, 402);
    await expect(ghost).toHaveAttribute("aria-label", /previewing Castle/);
    await other.getByRole("tab", { name: "Tiles" }).click();
    await expect(rows(other)).toHaveCount(0);
    await build(page);
    await expect(rows(other)).toContainText("Castle");
    await expect(ghost).toHaveCount(0);
    await page.mouse.move(510, 420);
    await expect(ghost).toBeVisible();
    await page.mouse.move(1000, 200);
    await expect(ghost).toHaveCount(0);
  } finally {
    await other.close();
  }
});

test("generated water can be erased, repainted and shared", async ({
  page,
  browser,
}) => {
  await create(page);
  await showTiles(page);
  const natural = (p: Page) => p.locator("tbody tr[data-generated=true]");
  await expect(natural(page).first()).toBeVisible();
  const before = await natural(page).count();
  const water = await natural(page).evaluateAll((rs) =>
    rs
      .map((r) => ({
        x: Number(r.children[0].textContent),
        y: Number(r.children[1].textContent),
        kind: r.children[2].textContent,
      }))
      .find(
        ({ x, y, kind }) =>
          kind === "Water" &&
          Math.abs(x - y) < 8 &&
          y !== 18 &&
          x + y > 20 &&
          x + y < 50,
      ),
  );
  expect(water).toBeTruthy();
  const { x, y } = water!;
  const other = await browser.newPage({
    viewport: { width: 1280, height: 800 },
  });
  try {
    await other.goto(page.url());
    await showTiles(other);
    await expect(natural(other)).toHaveCount(before);
    const edit = () => build(page, 32 * (x - y), 16 * (x + y - 36));
    await click(page, "Erase");
    await edit();
    await expect(natural(other)).toHaveCount(before - 1);
    await page.reload();
    await showTiles(page);
    await expect(natural(page)).toHaveCount(before - 1);
    for (const tool of ["Beach", "Water"]) {
      await click(page, "Build catalogue");
      await click(page, "Terrain");
      await click(page, tool);
      await edit();
      await expect(rows(other)).toContainText(tool);
    }
    // Draw across the open centre, away from randomized groves.
    await page.mouse.move(372, 370);
    await page.mouse.down();
    await page.mouse.move(468, 418, { steps: 1 });
    await page.mouse.up();
    await expect(rows(other)).toHaveCount(5);
    await other.reload();
    await showTiles(other);
    await expect(rows(other)).toHaveCount(5);
    await expect(natural(other)).toHaveCount(before - 1);
  } finally {
    await other.close();
  }
});

test("homepage explains live SQL and uses the official day and night logos", async ({
  page,
}) => {
  await page.goto("/");
  const logo = page.getByRole("img", { name: "Neon", exact: true });
  for (const mode of ["light", "dark"]) {
    await expect(logo).toHaveAttribute(
      "src",
      "/neon-logo-" + mode + "-mono.svg",
    );
    await logo.evaluate((el: HTMLImageElement) => el.decode());
    await click(page, "Toggle day and night");
  }
  await click(page, "About");
  const dialog = page.getByRole("dialog", { name: "About Pixel City" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Tiles");
  await expect(dialog).toContainText("Cursors");
  await expect(
    dialog.getByText("Neon Realtime", { exact: true }),
  ).toHaveAttribute("href", "https://neon.com/docs/realtime/overview");
  await expect(dialog.getByText("GitHub")).toHaveAttribute(
    "href",
    "https://github.com/samwillis/pixel-city",
  );
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});
