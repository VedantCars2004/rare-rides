import { test, expect, type Page, type Route } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const cars = [
  {
    id: "a",
    make: "Porsche",
    model: "911 GT3",
    generation_or_years: "992",
    rarity: 7,
    points: 49,
    createdAt: "2026-12-03T12:00:00Z",
    why: "An enthusiast icon.",
  },
  {
    id: "b",
    make: "Ferrari",
    model: "250 GTO",
    generation_or_years: "1962–1964",
    rarity: 10,
    points: 100,
    createdAt: "2026-12-02T12:00:00Z",
    why: "An extraordinary historic discovery.",
  },
  {
    id: "c",
    make: "Toyota",
    model: "Corolla",
    generation_or_years: "E210",
    rarity: 1,
    points: 1,
    createdAt: "2026-12-01T12:00:00Z",
    why: "An everyday companion.",
  },
  {
    id: "d",
    make: "BMW",
    model: "M3",
    generation_or_years: "E46",
    rarity: 5,
    points: 25,
    createdAt: "2026-11-30T12:00:00Z",
    why: "A familiar enthusiast favorite.",
  },
  {
    id: "e",
    make: "Lamborghini",
    model: "Diablo",
    generation_or_years: "1990–2001",
    rarity: 8,
    points: 64,
    createdAt: "2026-11-29T12:00:00Z",
    why: "A striking exotic.",
  },
];
const garage = {
  displayName: "Test_Driver",
  points: 239,
  totalSpots: 5,
  spots: cars,
};
const board = [
  { id: "leader", name: "Grid_Leader", points: 450, spots: 10, isYou: false },
  { id: "ui-driver", name: "Test_Driver", points: 239, spots: 5, isYou: true },
  { id: "scout", name: "Night_Scout", points: 100, spots: 1, isYou: false },
  { id: "runner", name: "Road_Runner", points: 25, spots: 1, isYou: false },
];
async function mockApis(page: Page) {
  // These fixtures never contact Firebase, Gemini, or production APIs.
  await page.route("**/api/**", (r) =>
    r.fulfill({ status: 503, json: { error: "Unmocked local test request" } }),
  );
  await page.route("**/api/auth/**", (r) => r.fulfill({ json: { ok: true } }));
  await page.route("**/api/garage", (r) => r.fulfill({ json: garage }));
  await page.route("**/api/leaderboard", (r) => r.fulfill({ json: board }));
  await page.route("**/api/friends", (r) =>
    r.fulfill({ json: board.filter((driver) => !driver.isYou) }),
  );
  await page.route("**/identitytoolkit.googleapis.com/**", (r) =>
    r.fulfill({
      json: {
        users: [
          {
            localId: "ui-driver",
            email: "driver@example.test",
            emailVerified: true,
            displayName: "Test Driver",
            providerUserInfo: [
              {
                providerId: "google.com",
                rawId: "ui-driver",
                email: "driver@example.test",
              },
            ],
            createdAt: "1797110000000",
            lastLoginAt: "1797110000000",
          },
        ],
      },
    }),
  );
}
async function authenticate(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      "firebase:authUser:rare-rides-ui-test:[DEFAULT]",
      JSON.stringify({
        uid: "ui-driver",
        email: "driver@example.test",
        emailVerified: true,
        displayName: "Test Driver",
        isAnonymous: false,
        providerData: [
          {
            providerId: "google.com",
            uid: "ui-driver",
            displayName: "Test Driver",
            email: "driver@example.test",
          },
        ],
        stsTokenManager: {
          refreshToken: "test-refresh",
          accessToken: "test-access",
          expirationTime: Date.now() + 3600000,
        },
        createdAt: "1797110000000",
        lastLoginAt: "1797110000000",
        apiKey: "rare-rides-ui-test",
        appName: "[DEFAULT]",
      }),
    );
  });
}
async function noOverflow(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  if (await page.locator(".menu-view").count())
    expect(
      await page
        .locator(".menu-view")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBe(true);
}
async function accessibility(page: Page) {
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    result.violations.map((v) => ({
      id: v.id,
      targets: v.nodes.map((n) => n.target),
    })),
  ).toEqual([]);
}
test.beforeEach(async ({ page }) => {
  await page.addInitScript(
    () =>
      !localStorage.getItem("rare-rides-game-preferences-v1") &&
      localStorage.setItem(
        "rare-rides-game-preferences-v1",
        JSON.stringify({
          sound: false,
          motion: false,
          lowGraphics: true,
          paint: "#c5f65b",
        }),
      ),
  );
  await mockApis(page);
});
test("game title screen, mission dialog, and narrow viewports", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: /Start game/ })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "RARE RIDES." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Mission briefing" }).click();
  await expect(
    page.getByRole("dialog", { name: "The world is your garage." }),
  ).toBeVisible();
  await accessibility(page);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  for (const [width, height] of [
    [320, 568],
    [360, 740],
    [390, 844],
    [768, 1024],
    [844, 390],
    [1440, 1000],
  ]) {
    await page.setViewportSize({ width, height });
    await noOverflow(page);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollHeight <= innerHeight,
      ),
    ).toBe(true);
  }
  await page.getByRole("link", { name: /Start game/ }).click();
  await expect(
    page.getByRole("heading", { name: "Your hunt starts here." }),
  ).toBeVisible();
});
test("login shows magic-link feedback", async ({ page }) => {
  await page.goto("/login");
  await page.route("**/accounts:sendOobCode?*", (r) =>
    r.fulfill({ json: { email: "driver@example.test" } }),
  );
  await page.getByLabel("Email address").fill("driver@example.test");
  await page.getByRole("button", { name: "Send me a sign-in link" }).click();
  await expect(page.getByRole("status")).toContainText("Check your inbox");
  await accessibility(page);
});
test("dashboard uses real response totals, levels, and evidence-based milestones", async ({
  page,
}) => {
  await authenticate(page);
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /Welcome back,.*Test_Driver/ }),
  ).toBeVisible();
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-label",
    "Level 2 progress",
  );
  await expect(page.getByText("11 XP to Level 3")).toBeVisible();
  await expect(page.locator(".lobby-stat").nth(2)).toContainText("1");
  await expect(page.locator(".lobby-stat").nth(3)).toContainText("#2");
  await page.getByRole("button", { name: /Your milestones/ }).click();
  await expect(page.locator(".achievement.unlocked")).toHaveCount(5);
  await expect(
    page.getByText("No challenge rewards or completion tracking."),
  ).toBeVisible();
  await accessibility(page);
  await noOverflow(page);
});
test("garage filters and sorts saved cars", async ({ page }) => {
  await authenticate(page);
  await page.goto("/garage");
  await expect(page.locator(".car-card")).toHaveCount(5);
  for (const [name, count] of [
    ["Common", 1],
    ["Uncommon", 1],
    ["Rare", 1],
    ["Exotic", 1],
    ["Legendary", 1],
  ] as const) {
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.locator(".car-card")).toHaveCount(count);
  }
  await page.getByRole("button", { name: /^All/ }).click();
  await page.getByLabel("Sort collection").selectOption("rarity");
  await expect(page.locator(".car-card").first()).toContainText("250 GTO");
  await page.getByLabel("Sort collection").selectOption("xp");
  await expect(page.locator(".car-card").first()).toContainText("250 GTO");
  await page.getByLabel("Sort collection").selectOption("make");
  await expect(page.locator(".car-card").first()).toContainText("BMW");
  await page.getByLabel("Search your garage").fill("porsche");
  await expect(page.locator(".car-card")).toHaveCount(1);
  await page.getByLabel("Search your garage").fill("missing");
  await expect(page.getByText("No rides in this lane. Yet.")).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.locator(".car-card")).toHaveCount(5);
  await accessibility(page);
  await noOverflow(page);
});
test("empty garage has no unlocked achievements", async ({ page }) => {
  await authenticate(page);
  await page.route("**/api/garage", (r) =>
    r.fulfill({
      json: { displayName: "Test_Driver", points: 0, totalSpots: 0, spots: [] },
    }),
  );
  await page.goto("/garage");
  await expect(
    page.getByText("Your story starts on the street."),
  ).toBeVisible();
  await page.goto("/profile");
  await expect(page.locator(".achievement")).toHaveCount(6);
  await expect(page.locator(".achievement.unlocked")).toHaveCount(0);
});
test("optional stats failure keeps homepage usable", async ({ page }) => {
  await authenticate(page);
  await page.route("**/api/garage", (r) =>
    r.fulfill({ status: 503, json: { error: "Garage unavailable" } }),
  );
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /Welcome back/ }),
  ).toBeVisible();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Garage unavailable",
  );
  await expect(
    page.getByRole("link", { name: "Start Hunt", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Field guide/i }),
  ).toBeVisible();
});
test("driver tag onboarding, conflict, and successful edit", async ({
  page,
}) => {
  await authenticate(page);
  let name = "";
  await page.route("**/api/garage", (r) =>
    r.fulfill({ json: { ...garage, displayName: name } }),
  );
  await page.goto("/profile");
  await expect(
    page.getByRole("heading", { name: "Every legend needs a name." }),
  ).toBeVisible();
  await page.getByLabel("Driver Tag", { exact: true }).fill("Taken_Driver");
  await page.route("**/api/profile", (r) =>
    r.fulfill({ status: 409, json: { error: "Name unavailable" } }),
  );
  await page.getByRole("button", { name: "Claim driver tag" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "Name unavailable",
  );
  await page.route("**/api/profile", (r) => {
    name = "New_Driver";
    return r.fulfill({ json: { ok: true } });
  });
  await page.getByLabel("Driver Tag", { exact: true }).fill("New_Driver");
  await page.getByRole("button", { name: "Claim driver tag" }).click();
  await expect(page.locator(".identity-card h2")).toHaveText("New_Driver");
  await expect(page.getByRole("status")).toContainText("Driver tag saved");
  await accessibility(page);
  await noOverflow(page);
});
test("rankings show podium, current player, and empty/error states", async ({
  page,
}) => {
  await authenticate(page);
  await page.goto("/leaderboard");
  await expect(page.locator(".podium-card")).toHaveCount(3);
  await expect(page.locator(".current-player")).toContainText("Test_Driver");
  await expect(page.getByText("You’re #2 among your friends.")).toBeVisible();
  await accessibility(page);
  await noOverflow(page);
  await page.route("**/api/leaderboard", (r) => r.fulfill({ json: [] }));
  await page.reload();
  await expect(page.getByText("Make a name for yourself.")).toBeVisible();
  await page.route("**/api/leaderboard", (r) =>
    r.fulfill({ status: 503, json: { error: "Unavailable" } }),
  );
  await page.reload();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "taking a pit stop",
  );
});
test("camera denial has permission guidance and retry", async ({ page }) => {
  await authenticate(page);
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException("Denied", "NotAllowedError");
    };
  });
  await page.goto("/hunt");
  await page.getByRole("button", { name: "Enable camera" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Allow camera access in your browser’s site settings",
  );
  await expect(
    page.getByRole("button", { name: "Try camera again" }),
  ).toBeVisible();
  await accessibility(page);
  await noOverflow(page);
});
test("live camera, capture, retake, loading, legendary reveal, and duplicate", async ({
  page,
  context,
}) => {
  await authenticate(page);
  await context.grantPermissions(["camera"], {
    origin: "http://127.0.0.1:3000",
  });
  const submissions: Route[] = [];
  await page.route("**/api/submit", (route) => {
    expect(route.request().postDataBuffer()?.length).toBeGreaterThan(1000);
    submissions.push(route);
  });
  await page.goto("/hunt");
  await page.getByRole("button", { name: "Enable camera" }).click();
  await expect(page.getByText("SCANNER READY", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Identify & collect" }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Capture car photo" }).click();
  await expect(page.getByText("CAPTURE READY", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Retake", exact: true }).click();
  await expect(page.getByText("SCANNER READY", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Capture car photo" }).click();
  await page.getByRole("button", { name: "Identify & collect" }).click();
  await expect(page.getByText("Finding your next collectible.")).toBeVisible();
  await expect.poll(() => submissions.length).toBe(1);
  await submissions[0].fulfill({
    status: 200,
    json: { ...cars[1], points: 100, previousPoints: 239, totalPoints: 339 },
  });
  await page
    .getByRole("button", { name: "Reveal discovery", exact: true })
    .click();
  await expect(page.locator(".reward-level-up")).toContainText("Level 3");
  await expect(
    page.getByText("Added to Garage", { exact: true }),
  ).toBeVisible();
  await expect(page.locator(".reveal")).toHaveClass(/legendary-reveal/);
  await expect(page.locator(".reveal-xp")).toContainText("+100");
  await accessibility(page);
  await noOverflow(page);
  await page.getByRole("button", { name: "Continue hunting" }).click();
  await expect(page.getByText("SCANNER READY", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Capture car photo" }).click();
  await page.getByRole("button", { name: "Identify & collect" }).click();
  await expect.poll(() => submissions.length).toBe(2);
  await submissions[1].fulfill({
    status: 409,
    json: { ...cars[1], points: 0, duplicate: true },
  });
  await expect(
    page.getByText("ALREADY IN YOUR GARAGE", { exact: true }),
  ).toBeVisible();
  await expect(page.locator(".reveal-xp")).toContainText("+0");
  await expect(page.locator(".reveal")).not.toHaveClass(/legendary-reveal/);
});
test("failed AI scan retains capture for retry and camera cancellation stops tracks", async ({
  page,
  context,
}) => {
  await authenticate(page);
  await context.grantPermissions(["camera"], {
    origin: "http://127.0.0.1:3000",
  });
  await page.route("**/api/submit", (r) =>
    r.fulfill({
      status: 502,
      json: { error: "AI provider unavailable. Try again." },
    }),
  );
  await page.goto("/hunt");
  await page.getByRole("button", { name: "Enable camera" }).click();
  await expect(page.getByText("SCANNER READY", { exact: true })).toBeVisible();
  await page.evaluate(() => {
    const video = document.querySelector("video")!;
    (window as unknown as { testStream: MediaStream }).testStream =
      video.srcObject as MediaStream;
  });
  await page
    .getByRole("button", { name: "Cancel camera", exact: true })
    .click();
  expect(
    await page.evaluate(() =>
      (window as unknown as { testStream: MediaStream }).testStream
        .getTracks()
        .every((t) => t.readyState === "ended"),
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "Enable camera" }).click();
  await expect(page.getByText("SCANNER READY", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Capture car photo" }).click();
  await page.getByRole("button", { name: "Identify & collect" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "AI provider unavailable",
  );
  await expect(
    page.getByRole("button", { name: "Identify & collect" }),
  ).toBeEnabled();
  await page.getByRole("button", { name: "Discard capture" }).click();
  await expect(
    page.getByRole("button", { name: "Identify & collect" }),
  ).toBeDisabled();
});
test("reduced motion disables decorative animations", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  expect(
    await page
      .locator(".game-view-content")
      .first()
      .evaluate((el) => getComputedStyle(el).animationName),
  ).toBe("none");
});

test("friends can be added and removed from a personal leaderboard", async ({
  page,
}) => {
  await authenticate(page);
  let friends = [board[0]];
  await page.route("**/api/leaderboard", (route) =>
    route.fulfill({
      json: [...friends, board[1]].sort((a, b) => b.points - a.points),
    }),
  );
  await page.route("**/api/friends", async (route) => {
    if (route.request().method() === "POST") {
      const body = route.request().postDataJSON();
      if (body.name === "Missing_Driver")
        return route.fulfill({
          status: 404,
          json: { error: "No driver found with that tag." },
        });
      if (body.name === "Test_Driver")
        return route.fulfill({
          status: 400,
          json: { error: "You’re already on your own leaderboard." },
        });
      if (!friends.some((friend) => friend.id === board[2].id))
        friends.push(board[2]);
      return route.fulfill({ json: { ok: true } });
    }
    if (route.request().method() === "DELETE") {
      const body = route.request().postDataJSON();
      friends = friends.filter((friend) => friend.id !== body.id);
      return route.fulfill({ json: { ok: true } });
    }
    return route.fulfill({ json: friends });
  });
  await page.goto("/leaderboard");
  await expect(page.locator(".ranking-row:not(.ranking-header)")).toHaveCount(
    2,
  );
  await expect(page.locator(".ranking-table")).not.toContainText("Road_Runner");
  await page
    .getByLabel("Friend’s Driver Tag", { exact: true })
    .fill("Missing_Driver");
  await page.getByRole("button", { name: "Add friend", exact: true }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "No driver found",
  );
  await page
    .getByLabel("Friend’s Driver Tag", { exact: true })
    .fill("Test_Driver");
  await page.getByRole("button", { name: "Add friend", exact: true }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "already on your own",
  );
  await page
    .getByLabel("Friend’s Driver Tag", { exact: true })
    .fill("Night_Scout");
  await page.getByRole("button", { name: "Add friend", exact: true }).click();
  await expect(page.locator(".ranking-row:not(.ranking-header)")).toHaveCount(
    3,
  );
  await expect(page.locator(".friends-list")).toContainText("Night_Scout");
  await page
    .getByLabel("Friend’s Driver Tag", { exact: true })
    .fill("Night_Scout");
  await page.getByRole("button", { name: "Add friend", exact: true }).click();
  await expect(page.locator(".ranking-row:not(.ranking-header)")).toHaveCount(
    3,
  );
  await page
    .getByRole("button", { name: "Remove Grid_Leader", exact: true })
    .click();
  await expect(page.locator(".ranking-table")).not.toContainText("Grid_Leader");
  await expect(page.getByText("You’re #1 among your friends.")).toBeVisible();
  await accessibility(page);
  await noOverflow(page);
  await page
    .getByRole("button", { name: "Remove Night_Scout", exact: true })
    .click();
  await expect(page.locator(".ranking-row:not(.ranking-header)")).toHaveCount(
    1,
  );
  await expect(
    page.getByText(
      "Your crew starts with you. Add a friend above to start the competition.",
    ),
  ).toBeVisible();
  await expect(page.locator(".ranking-table")).toContainText("Test_Driver");
  await expect(page.locator(".podium-card")).toHaveCount(0);
});
test("leaderboard requires sign-in and the landing page reveals no player rankings", async ({
  page,
}) => {
  let rankingRequests = 0;
  await page.route("**/api/leaderboard", (route) => {
    rankingRequests++;
    return route.fulfill({ status: 401, json: { error: "Sign in first" } });
  });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "RARE RIDES." }),
  ).toBeVisible();
  expect(rankingRequests).toBe(0);
  await page.goto("/leaderboard");
  await expect(page).toHaveURL(/\/login$/);
  expect(rankingRequests).toBe(0);
});

test("collectibles can be inspected and featured in the showroom", async ({
  page,
}) => {
  await authenticate(page);
  await page.goto("/garage");
  await page
    .getByRole("button", { name: "Inspect Ferrari 250 GTO", exact: true })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Ferrari 250 GTO",
    exact: true,
  });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("100 XP");
  await expect(dialog).toContainText("Original stylized illustration");
  await dialog.getByRole("button", { name: "Display in showroom" }).click();
  await expect(page).toHaveURL("http://127.0.0.1:3000/");
  await expect(page.locator(".showroom-feature")).toContainText("250 GTO");
  await page.getByRole("button", { name: "Next collected ride" }).click();
  await expect(page.locator(".showroom-feature")).toContainText("Corolla");
  await page.getByRole("button", { name: "Previous collected ride" }).click();
  await expect(page.locator(".showroom-feature")).toContainText("250 GTO");
  await accessibility(page);
});
test("game settings persist, dialogs support Escape, and paint is cosmetic", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Start game/ }).waitFor();
  const settings = page.getByRole("button", {
    name: "Game settings",
    exact: true,
  });
  await settings.click();
  let dialog = page.getByRole("dialog", { name: "Game settings", exact: true });
  await expect(
    dialog.getByRole("button", { name: "Interface sound", exact: true }),
  ).toHaveAttribute("aria-pressed", "false");
  await dialog
    .getByRole("button", { name: "Interface sound", exact: true })
    .click();
  await expect(
    dialog.getByRole("button", { name: "Interface sound", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await accessibility(page);
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(settings).toBeFocused();
  await page
    .getByRole("button", { name: "Signal orange showroom paint", exact: true })
    .click();
  await expect(
    page.getByRole("button", {
      name: "Signal orange showroom paint",
      exact: true,
    }),
  ).toHaveAttribute("aria-pressed", "true");
  // A client-side route change preserves preferences without changing game data.
  await page.getByRole("link", { name: /Start game/ }).click();
  await settings.click();
  dialog = page.getByRole("dialog", { name: "Game settings", exact: true });
  await expect(
    dialog.getByRole("button", { name: "Interface sound", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  expect(
    await page.evaluate(
      () =>
        JSON.parse(
          localStorage.getItem("rare-rides-game-preferences-v1") || "{}",
        ).paint,
    ),
  ).toBe("#fa8e51");
});
test("game remains usable without WebGL", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...args: unknown[]
    ) {
      if (type === "webgl2" || type === "webgl") return null;
      return original.apply(this, [type, ...args] as Parameters<
        typeof original
      >);
    } as typeof original;
  });
  await page.goto("/");
  await expect(page.getByRole("link", { name: /Start game/ })).toBeVisible();
  await expect(page.locator(".garage-stage")).toHaveAttribute(
    "data-renderer",
    "fallback",
  );
  await expect(
    page.getByText("ILLUSTRATED SHOWROOM", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "How to play", exact: true }).click();
  await expect(
    page.getByRole("dialog", { name: "Your next great find." }),
  ).toBeVisible();
});

test("showroom camera and cosmetic paint change the rendered scene", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Start game", exact: true }).waitFor();
  await expect(page.locator(".garage-stage")).not.toHaveAttribute(
    "data-renderer",
    "loading",
  );
  if (
    (await page.locator(".garage-stage").getAttribute("data-renderer")) ===
    "fallback"
  ) {
    await expect(
      page.getByRole("button", { name: "Rotate showroom right" }),
    ).toBeDisabled();
    return;
  }
  const canvas = page.locator(".garage-canvas canvas");
  const before = await canvas.screenshot();
  await page.getByRole("button", { name: "Rotate showroom right" }).click();
  const rotated = await canvas.screenshot();
  expect(rotated.equals(before)).toBe(false);
  await page
    .getByRole("button", { name: "Signal orange showroom paint" })
    .click();
  const painted = await canvas.screenshot();
  expect(painted.equals(rotated)).toBe(false);
  await page
    .getByRole("button", { name: "Game settings", exact: true })
    .click();
  await page
    .getByRole("dialog", { name: "Game settings", exact: true })
    .getByRole("button", { name: "Interface sound", exact: true })
    .click();
  await page.reload();
  await page.getByRole("link", { name: "Start game", exact: true }).waitFor();
  await expect(
    page.getByRole("button", { name: "Signal orange showroom paint" }),
  ).toHaveAttribute("aria-pressed", "true");
  await page
    .getByRole("button", { name: "Game settings", exact: true })
    .click();
  await expect(
    page
      .getByRole("dialog", { name: "Game settings", exact: true })
      .getByRole("button", { name: "Interface sound", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});
test("unsupported fullscreen gives guidance without blocking the game", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Start game", exact: true }).waitFor();
  await page.evaluate(() =>
    Object.defineProperty(document.documentElement, "requestFullscreen", {
      value: undefined,
      configurable: true,
    }),
  );
  await page
    .getByRole("button", { name: "Game settings", exact: true })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Game settings",
    exact: true,
  });
  await dialog
    .getByRole("button", { name: "Enter fullscreen", exact: true })
    .click();
  await expect(dialog.getByRole("status")).toContainText(
    "Fullscreen is unavailable",
  );
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "Start game", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Your hunt starts here." }),
  ).toBeVisible();
});
