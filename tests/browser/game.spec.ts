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
async function samePage(page: Page) {
  expect(new URL(page.url()).pathname).toBe("/");
  expect(new URL(page.url()).search).toBe("");
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <= innerWidth &&
        document.documentElement.scrollHeight <= innerHeight,
    ),
  ).toBe(true);
  const popup = page.locator("dialog[open]");
  if (await popup.count())
    expect(
      await popup.evaluate((node) => node.scrollWidth <= node.clientWidth),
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
async function home(page: Page, player = true) {
  if (player) await authenticate(page);
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Hunt", exact: true }),
  ).toBeEnabled();
}
async function close(page: Page) {
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await samePage(page);
}
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("rare-rides-game-preferences-v1"))
      localStorage.setItem(
        "rare-rides-game-preferences-v1",
        JSON.stringify({
          sound: false,
          motion: false,
          lowGraphics: true,
          paint: "#c5f65b",
        }),
      );
  });
  await mockApis(page);
});

test("one game screen with three popup controls and no milestones or page navigation", async ({
  page,
}) => {
  let rankings = 0;
  await page.route("**/api/leaderboard", (route) => {
    rankings++;
    return route.fulfill({ json: board });
  });
  await home(page);
  await expect(
    page.getByRole("heading", { name: "RARE RIDES." }),
  ).toBeVisible();
  await expect(page.locator(".bubble-controls button")).toHaveCount(3);
  await expect(
    page.locator(".game-dock,.lobby-objective,.achievement,.challenge-panel"),
  ).toHaveCount(0);
  await expect(page.locator('a[href^="/"]')).toHaveCount(0);
  expect(rankings).toBe(0);
  for (const control of [
    "My garage",
    "Friends leaderboard",
    "Driver settings",
    "How to play",
  ]) {
    await page.getByRole("button", { name: control, exact: true }).click();
    await expect(
      page.getByRole("dialog", { name: control, exact: true }),
    ).toBeVisible();
    await samePage(page);
    await accessibility(page);
    await close(page);
  }
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [768, 1024],
    [844, 390],
    [1440, 1000],
  ]) {
    await page.setViewportSize({ width, height });
    await samePage(page);
  }
});
test("guest sign-in is a popup and email links return to this game screen", async ({
  page,
}) => {
  let calls = 0;
  await page.route("**/api/leaderboard", (route) => {
    calls++;
    return route.fulfill({ status: 401, json: { error: "Sign in first" } });
  });
  await home(page, false);
  await page
    .getByRole("button", { name: "Friends leaderboard", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Sign in", exact: true }),
  ).toBeVisible();
  expect(calls).toBe(0);
  await expect(
    page.getByRole("button", { name: "Continue with Google" }),
  ).toBeVisible();
  await page.getByText("Use email instead", { exact: true }).click();
  await page.route("**/accounts:sendOobCode?*", (route) => {
    const body = route.request().postDataJSON();
    expect(body.continueUrl).toBe("http://127.0.0.1:3000/?open=hunt");
    return route.fulfill({ json: { email: "driver@example.test" } });
  });
  await page
    .getByLabel("Email address", { exact: true })
    .fill("driver@example.test");
  await page.getByRole("button", { name: "Send sign-in link" }).click();
  await expect(page.getByRole("status")).toContainText("Check your inbox");
  await accessibility(page);
  await samePage(page);
});
test("legacy email links preserve their code and complete in the same popup", async ({
  page,
}) => {
  const now = Math.floor(Date.now() / 1000),
    base64 = (value: unknown) =>
      Buffer.from(JSON.stringify(value)).toString("base64url");
  const token = `${base64({ alg: "RS256", typ: "JWT" })}.${base64({ sub: "ui-driver", user_id: "ui-driver", aud: "rare-rides-ui-test", iss: "https://securetoken.google.com/rare-rides-ui-test", iat: now, exp: now + 3600, auth_time: now, email: "driver@example.test", firebase: { sign_in_provider: "password" } })}.fixture`;
  await page.route("**/accounts:signInWithEmailLink?*", (route) => {
    const body = route.request().postDataJSON();
    expect(body.oobCode).toBe("fixture-code");
    expect(body.email).toBe("driver@example.test");
    return route.fulfill({
      json: {
        localId: "ui-driver",
        idToken: token,
        refreshToken: "fixture-refresh",
        expiresIn: "3600",
        email: "driver@example.test",
        isNewUser: false,
      },
    });
  });
  await page.goto(
    "/login?mode=signIn&oobCode=fixture-code&apiKey=rare-rides-ui-test",
  );
  await expect(
    page.getByRole("dialog", { name: "Sign in", exact: true }),
  ).toBeVisible();
  await page.getByLabel("Confirm your email").fill("driver@example.test");
  await page.getByRole("button", { name: "Complete sign-in" }).click();
  await expect(
    page.getByRole("dialog", { name: "Driver settings", exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("Driver Tag", { exact: true })).toHaveValue(
    "Test_Driver",
  );
  await samePage(page);
});
test("garage search, rarity filter, and car inspection stay inside one popup", async ({
  page,
}) => {
  await home(page);
  await page.getByRole("button", { name: "My garage", exact: true }).click();
  await expect(page.locator(".car-card")).toHaveCount(5);
  await page.getByLabel("Filter by rarity").selectOption("Legendary");
  await expect(page.locator(".car-card")).toHaveCount(1);
  await expect(page.locator(".car-card")).toContainText("250 GTO");
  await page.getByLabel("Filter by rarity").selectOption("All");
  await page.getByLabel("Search your garage").fill("missing");
  await expect(page.getByText("No cars match.")).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.locator(".car-card")).toHaveCount(5);
  await page.getByRole("button", { name: "Inspect Ferrari 250 GTO" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(1);
  await expect(page.locator(".simple-car-detail")).toContainText("100 XP");
  await page.getByRole("button", { name: "Display in showroom" }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(page.locator(".simple-featured")).toContainText("250 GTO");
  await samePage(page);
  await accessibility(page);
});
test("an empty garage offers a hunt without another page", async ({
  page,
  context,
}) => {
  await authenticate(page);
  await page.route("**/api/garage", (route) =>
    route.fulfill({
      json: { displayName: "Test_Driver", points: 0, totalSpots: 0, spots: [] },
    }),
  );
  await context.grantPermissions(["camera"], {
    origin: "http://127.0.0.1:3000",
  });
  await page.goto("/");
  await page.getByRole("button", { name: "My garage", exact: true }).click();
  await expect(page.getByText("Your first find is out there.")).toBeVisible();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Hunt", exact: true })
    .click();
  await expect(page.getByText("SCANNER READY", { exact: true })).toBeVisible();
  await samePage(page);
  await close(page);
});
test("friends are added, ranked, and removed in a single list", async ({
  page,
}) => {
  await authenticate(page);
  let friends = [board[0]];
  await page.route("**/api/leaderboard", (route) =>
    route.fulfill({
      json: [...friends, board[1]].sort((a, b) => b.points - a.points),
    }),
  );
  await page.route("**/api/friends", (route) => {
    const body = route.request().postDataJSON();
    if (route.request().method() === "DELETE") {
      friends = friends.filter((friend) => friend.id !== body.id);
      return route.fulfill({ json: { ok: true } });
    }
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
  });
  await page.goto("/");
  await page
    .getByRole("button", { name: "Friends leaderboard", exact: true })
    .click();
  await expect(page.locator(".simple-rankings>li")).toHaveCount(2);
  await expect(page.locator(".simple-rankings")).not.toContainText(
    "Road_Runner",
  );
  for (const [name, message] of [
    ["Missing_Driver", "No driver found"],
    ["Test_Driver", "already on your own"],
  ]) {
    await page.getByLabel("Friend’s Driver Tag", { exact: true }).fill(name);
    await page.getByRole("button", { name: "Add friend", exact: true }).click();
    await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
      message,
    );
  }
  await page
    .getByLabel("Friend’s Driver Tag", { exact: true })
    .fill("Night_Scout");
  await page.getByRole("button", { name: "Add friend", exact: true }).click();
  await expect(page.locator(".simple-rankings>li")).toHaveCount(3);
  await page
    .getByLabel("Friend’s Driver Tag", { exact: true })
    .fill("Night_Scout");
  await page.getByRole("button", { name: "Add friend", exact: true }).click();
  await expect(page.locator(".simple-rankings>li")).toHaveCount(3);
  await page.getByRole("button", { name: "Remove Grid_Leader" }).click();
  await expect(page.locator(".simple-rankings")).not.toContainText(
    "Grid_Leader",
  );
  await expect(page.locator(".simple-rankings>li").first()).toContainText(
    "Test_Driver",
  );
  await accessibility(page);
  await samePage(page);
  await page.getByRole("button", { name: "Remove Night_Scout" }).click();
  await expect(page.locator(".simple-rankings>li")).toHaveCount(1);
  await expect(
    page.getByText("Add a friend above to start the competition."),
  ).toBeVisible();
});
test("driver setup handles conflicts then continues directly into the camera", async ({
  page,
  context,
}) => {
  await authenticate(page);
  let name = "";
  await page.route("**/api/garage", (route) =>
    route.fulfill({ json: { ...garage, displayName: name } }),
  );
  await context.grantPermissions(["camera"], {
    origin: "http://127.0.0.1:3000",
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Hunt", exact: true }).click();
  await expect(
    page.getByRole("dialog", { name: "Choose your Driver Tag" }),
  ).toBeVisible();
  await page.route("**/api/profile", (route) =>
    route.fulfill({ status: 409, json: { error: "Name unavailable" } }),
  );
  await page.getByLabel("Driver Tag", { exact: true }).fill("Taken_Driver");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toHaveText(
    "Name unavailable",
  );
  await page.route("**/api/profile", (route) => {
    name = "New_Driver";
    return route.fulfill({ json: { ok: true } });
  });
  await page.getByLabel("Driver Tag", { exact: true }).fill("New_Driver");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("SCANNER READY", { exact: true })).toBeVisible();
  await expect(page.locator(".simple-player")).toContainText("New_Driver");
  await samePage(page);
});
test("driver settings are a small popup and persist after reloading", async ({
  page,
}) => {
  await home(page);
  await page
    .getByRole("button", { name: "Driver settings", exact: true })
    .click();
  const popup = page.getByRole("dialog", {
    name: "Driver settings",
    exact: true,
  });
  await expect(page.getByLabel("Driver Tag", { exact: true })).toHaveValue(
    "Test_Driver",
  );
  await popup.getByRole("button", { name: "Interface sound" }).click();
  await expect(
    popup.getByRole("button", { name: "Interface sound" }),
  ).toHaveAttribute("aria-pressed", "true");
  await accessibility(page);
  await close(page);
  await page.reload();
  await page
    .getByRole("button", { name: "Driver settings", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Interface sound" }),
  ).toHaveAttribute("aria-pressed", "true");
  await samePage(page);
});
test("camera denial explains how to retry", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException("Denied", "NotAllowedError");
    };
  });
  await home(page);
  await page.getByRole("button", { name: "Hunt", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "Allow camera access in your browser’s site settings",
  );
  await expect(
    page.getByRole("button", { name: "Try camera again" }),
  ).toBeVisible();
  await accessibility(page);
  await samePage(page);
});
test("capture, retake, scan, automatic reveal, and duplicate all stay on the game screen", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["camera"], {
    origin: "http://127.0.0.1:3000",
  });
  const submissions: Route[] = [];
  await page.route("**/api/submit", (route) => {
    expect(route.request().postDataBuffer()?.length).toBeGreaterThan(1000);
    submissions.push(route);
  });
  await home(page);
  await page.getByRole("button", { name: "Hunt", exact: true }).click();
  await expect(page.getByText("SCANNER READY", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Identify car", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Capture car photo" }).click();
  await expect(page.getByText("CAPTURE READY", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Retake", exact: true }).click();
  await expect(page.getByText("SCANNER READY", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Capture car photo" }).click();
  await page.getByRole("button", { name: "Identify car", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("details");
  await expect.poll(() => submissions.length).toBe(1);
  await submissions[0].fulfill({
    json: { ...cars[1], points: 100, previousPoints: 239, totalPoints: 339 },
  });
  await expect(
    page.getByText("Added to Garage", { exact: true }),
  ).toBeVisible();
  await expect(page.locator(".simple-earned")).toContainText("+100");
  await expect(page.locator(".simple-level-up")).toContainText("Level 3");
  await expect(
    page.getByRole("button", { name: "Reveal discovery" }),
  ).toHaveCount(0);
  await accessibility(page);
  await samePage(page);
  await page.getByRole("button", { name: "Hunt again" }).click();
  await expect(page.getByText("SCANNER READY", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Capture car photo" }).click();
  await page.getByRole("button", { name: "Identify car", exact: true }).click();
  await expect.poll(() => submissions.length).toBe(2);
  await submissions[1].fulfill({
    status: 409,
    json: { ...cars[1], points: 0, duplicate: true },
  });
  await expect(
    page.getByText("ALREADY IN YOUR GARAGE", { exact: true }),
  ).toBeVisible();
  await expect(page.locator(".simple-earned")).toContainText("+0");
  await expect(page.locator(".simple-reveal")).not.toHaveClass(
    /legendary-reveal/,
  );
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "My garage", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "My garage", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".car-card")).toHaveCount(5);
  await samePage(page);
});
test("scan failures retain the capture and closing the popup stops the live camera", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["camera"], {
    origin: "http://127.0.0.1:3000",
  });
  await page.route("**/api/submit", (route) =>
    route.fulfill({
      status: 503,
      json: {
        error:
          "The scan service has reached its usage limit. Please try again later.",
        code: "AI_QUOTA",
        requestId: "test-scan",
      },
    }),
  );
  await home(page);
  await page.getByRole("button", { name: "Hunt", exact: true }).click();
  await expect(page.getByText("SCANNER READY", { exact: true })).toBeVisible();
  await page.evaluate(() => {
    (window as unknown as { testStream: MediaStream }).testStream =
      document.querySelector("video")!.srcObject as MediaStream;
  });
  await close(page);
  expect(
    await page.evaluate(() =>
      (window as unknown as { testStream: MediaStream }).testStream
        .getTracks()
        .every((track) => track.readyState === "ended"),
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "Hunt", exact: true }).click();
  await expect(page.getByText("SCANNER READY", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Capture car photo" }).click();
  await page.getByRole("button", { name: "Identify car", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "The scan service has reached its usage limit",
  );
  await expect(
    page.getByRole("img", { name: "Your captured car", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Identify car", exact: true }),
  ).toBeEnabled();
  await samePage(page);
});
test("stats failure leaves hunting available", async ({ page, context }) => {
  await authenticate(page);
  await page.route("**/api/garage", (route) =>
    route.fulfill({ status: 503, json: { error: "Garage unavailable" } }),
  );
  await context.grantPermissions(["camera"], {
    origin: "http://127.0.0.1:3000",
  });
  await page.goto("/");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Your garage couldn’t load",
  );
  await expect(
    page.getByRole("button", { name: "Hunt", exact: true }),
  ).toBeEnabled();
  await page.getByRole("button", { name: "Hunt", exact: true }).click();
  await expect(page.getByText("SCANNER READY", { exact: true })).toBeVisible();
});
test("legacy page links open their popup and end at the root URL", async ({
  page,
  context,
}) => {
  await authenticate(page);
  await context.grantPermissions(["camera"], {
    origin: "http://127.0.0.1:3000",
  });
  for (const [path, title] of [
    ["/garage", "My garage"],
    ["/leaderboard", "Friends leaderboard"],
    ["/profile", "Driver settings"],
    ["/login", "Driver settings"],
    ["/hunt", "Hunt"],
  ]) {
    await page.goto(path);
    await expect(
      page.getByRole("dialog", { name: title, exact: true }),
    ).toBeVisible();
    await samePage(page);
    await close(page);
  }
});
test("showroom remains interactive and works without WebGL", async ({
  page,
}) => {
  await home(page, false);
  await expect(page.locator(".garage-stage")).toHaveAttribute(
    "data-renderer",
    /^(webgl|fallback)$/,
  );
  if (
    (await page.locator(".garage-stage").getAttribute("data-renderer")) ===
    "webgl"
  ) {
    const canvas = page.locator(".garage-canvas canvas"),
      before = await canvas.screenshot();
    await page
      .getByRole("region", {
        name: "Interactive showroom. Stylized vehicle illustration.",
      })
      .focus();
    await page.keyboard.press("ArrowRight");
    expect((await canvas.screenshot()).equals(before)).toBe(false);
  }
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...args: unknown[]
    ) {
      if (type === "webgl" || type === "webgl2") return null;
      return original.apply(this, [type, ...args] as Parameters<
        typeof original
      >);
    } as typeof original;
  });
  await page.reload();
  await expect(page.locator(".garage-stage")).toHaveAttribute(
    "data-renderer",
    "fallback",
  );
  await page.getByRole("button", { name: "How to play" }).click();
  await expect(page.getByRole("dialog", { name: "How to play" })).toBeVisible();
  await accessibility(page);
});
// Inspect real rendered pixels without the lime HUD obscuring a missing car.
async function showroomFrame(page: Page) {
  const png = await page.locator(".garage-canvas canvas").screenshot({
    style:
      ".simple-hud,.game-view,.scene-interaction{visibility:hidden!important}",
  });
  const pixels = await page.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(image, 0, 0);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let green = 0,
      background = 0;
    for (let i = 0; i < data.length; i += 4) {
      const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
      if (g > r * 1.05 && g > b * 1.25 && g > 65 && r > 35) green++;
      // Above the car: rotating the collectible must leave the room stationary.
      if (i < canvas.width * canvas.height * 4 * 0.25)
        background = (Math.imul(background, 31) + r + g * 3 + b * 7) | 0;
    }
    return { green, background };
  }, png.toString("base64"));
  return { ...pixels, png };
}
test("complete rotations keep the car visible and the camera inside the showroom", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await home(page, false);
  await expect(page.locator(".garage-stage")).toHaveAttribute(
    "data-renderer",
    "webgl",
  );
  const initial = await showroomFrame(page);
  const control = page.getByRole("region", {
    name: "Interactive showroom. Stylized vehicle illustration.",
  });
  let changed = false;
  // More than two revolutions, reversing direction halfway through.
  for (const direction of ["ArrowRight", "ArrowLeft"]) {
    for (let angle = 0; angle < 12; angle++) {
      await control.focus();
      for (let i = 0; i < 4; i++) await page.keyboard.press(direction);
      const frame = await showroomFrame(page);
      expect(frame.green).toBeGreaterThan(2000);
      expect(frame.background).toBe(initial.background);
      changed ||= !frame.png.equals(initial.png);
      await expect(page.locator(".garage-stage")).toHaveAttribute(
        "data-renderer",
        "webgl",
      );
    }
  }
  expect(changed).toBe(true);
  expect(errors).toEqual([]);
});
test("animated dragging survives resizing, popups, and GPU context loss", async ({
  page,
  context,
  isMobile,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "rare-rides-game-preferences-v1",
      JSON.stringify({
        sound: false,
        motion: true,
        lowGraphics: false,
        paint: "#c5f65b",
      }),
    ),
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await home(page, false);
  const stage = page.locator(".garage-stage");
  await expect(stage).toHaveAttribute("data-renderer", "webgl");
  const initial = await showroomFrame(page);
  const bounds = (await page.locator(".scene-interaction").boundingBox())!;
  const start = {
    x: bounds.x + bounds.width * 0.35,
    y: bounds.y + bounds.height * 0.6,
  };
  const distance = bounds.width * 0.55;
  if (isMobile) {
    const touch = await context.newCDPSession(page);
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [start],
    });
    for (let i = 1; i <= 16; i++)
      await touch.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: start.x + (distance * i) / 16, y: start.y }],
      });
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await touch.detach();
  } else {
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + distance, start.y, { steps: 16 });
    await page.mouse.up();
  }
  const dragged = await showroomFrame(page);
  expect(dragged.green).toBeGreaterThan(2000);
  expect(dragged.background).toBe(initial.background);
  expect(dragged.png.equals(initial.png)).toBe(false);
  await page.getByRole("button", { name: "How to play" }).click();
  await close(page);
  await page.setViewportSize(
    isMobile ? { width: 844, height: 390 } : { width: 1100, height: 740 },
  );
  await expect(stage).toHaveAttribute("data-renderer", "webgl");
  expect((await showroomFrame(page)).green).toBeGreaterThan(2000);
  await page.setViewportSize(
    isMobile ? { width: 390, height: 844 } : { width: 1440, height: 1000 },
  );
  // Exercise the actual driver extension, rather than a synthetic DOM event.
  await page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>(
      ".garage-canvas canvas",
    )!;
    const extension = canvas
      .getContext("webgl2")!
      .getExtension("WEBGL_lose_context")!;
    (
      window as typeof window & { restoreShowroom?: () => void }
    ).restoreShowroom = () => extension.restoreContext();
    extension.loseContext();
  });
  await expect(stage).toHaveAttribute("data-renderer", "fallback");
  await expect(page.locator(".showroom-fallback")).toBeVisible();
  await expect(page.locator(".garage-canvas")).toBeHidden();
  await page.getByRole("button", { name: "How to play" }).click();
  await close(page);
  await page.evaluate(() =>
    (
      window as typeof window & { restoreShowroom: () => void }
    ).restoreShowroom(),
  );
  await expect(stage).toHaveAttribute("data-renderer", "webgl");
  expect((await showroomFrame(page)).green).toBeGreaterThan(2000);
  await expect(page.locator(".showroom-fallback")).toBeHidden();
});
test("motion preference respects the device and unsupported fullscreen gives guidance", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await home(page);
  await page
    .getByRole("button", { name: "Driver settings", exact: true })
    .click();
  await page.getByRole("button", { name: "Ambient motion" }).click();
  await expect(
    page.getByRole("button", { name: "Ambient motion" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".game-app")).toHaveClass(/still-mode/);
  await page.getByText("More options", { exact: true }).click();
  await page.evaluate(() =>
    Object.defineProperty(document.documentElement, "requestFullscreen", {
      value: undefined,
      configurable: true,
    }),
  );
  await page
    .getByRole("button", { name: "Enter fullscreen", exact: true })
    .click();
  await expect(page.getByRole("dialog").getByRole("status")).toContainText(
    "Fullscreen isn’t available",
  );
  await close(page);
});
