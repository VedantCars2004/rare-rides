import test, { beforeEach, afterEach, mock } from "node:test";
import assert from "node:assert/strict";
import { identifyCar, IdentificationError } from "../lib/scanIdentification.ts";

const photo = { mime: "image/jpeg", data: "private-photo-data" };
const car = {
  valid: true,
  make: "Toyota",
  model: "Corolla",
  generation_or_years: "E210",
  rarity: 1,
  why: "An everyday companion.",
};
const gemini = (value = car) =>
  Response.json({
    candidates: [
      {
        content: { parts: [{ text: JSON.stringify(value) }] },
        finishReason: "STOP",
      },
    ],
  });
const names = ["AI_API_KEY", "AI_PROVIDER", "AI_MODEL", "AI_BASE_URL"];
let previous;
beforeEach(() => {
  previous = Object.fromEntries(names.map((name) => [name, process.env[name]]));
  names.forEach((name) => delete process.env[name]);
  process.env.AI_API_KEY = "test-secret-key";
});
afterEach(() => {
  mock.restoreAll();
  for (const name of names) {
    if (previous[name] === undefined) delete process.env[name];
    else process.env[name] = previous[name];
  }
});

test("scan sends the photo with current Gemini parameters and validates its structured answer", async () => {
  const fetch = mock.method(globalThis, "fetch", async (url, init) => {
    assert.match(url, /gemini-3\.5-flash-lite:generateContent$/);
    assert.equal(init.headers["x-goog-api-key"], "test-secret-key");
    assert(!url.includes("test-secret-key"));
    const body = JSON.parse(init.body);
    assert.deepEqual(body.contents[0].parts[1].inlineData, {
      mimeType: photo.mime,
      data: photo.data,
    });
    assert.deepEqual(body.generationConfig.thinkingConfig, {
      thinkingLevel: "MINIMAL",
    });
    assert.deepEqual(
      body.generationConfig.responseSchema.required,
      Object.keys(car),
    );
    return gemini();
  });
  assert.deepEqual(await identifyCar("untrusted hint", photo), car);
  assert.equal(fetch.mock.callCount(), 1);
});
test("retired Flash configuration migrates to the working model instead of requesting the missing endpoint", async () => {
  process.env.AI_MODEL = "gemini-2.5-flash";
  mock.method(globalThis, "fetch", async (url, init) => {
    assert.match(url, /gemini-3\.5-flash-lite:generateContent$/);
    assert.deepEqual(JSON.parse(init.body).generationConfig.thinkingConfig, {
      thinkingLevel: "MINIMAL",
    });
    return gemini();
  });
  await identifyCar("", photo);
});
test("existing 2.5 Flash-Lite configuration retains its supported budget", async () => {
  process.env.AI_MODEL = "gemini-2.5-flash-lite";
  mock.method(globalThis, "fetch", async (_url, init) => {
    assert.deepEqual(JSON.parse(init.body).generationConfig.thinkingConfig, {
      thinkingBudget: 0,
    });
    return gemini();
  });
  await identifyCar("", photo);
});
test("missing key and unsupported provider fail before making a network request", async () => {
  const fetch = mock.method(globalThis, "fetch", () => {
    throw Error("unexpected request");
  });
  delete process.env.AI_API_KEY;
  await assert.rejects(identifyCar("", photo), {
    code: "AI_CONFIGURATION",
    status: 503,
  });
  process.env.AI_API_KEY = "test-secret-key";
  process.env.AI_PROVIDER = "invalid";
  await assert.rejects(identifyCar("", photo), { code: "AI_CONFIGURATION" });
  assert.equal(fetch.mock.callCount(), 0);
});
test("quota and credentials failures are distinct, safe, and are never retried", async () => {
  for (const [status, expected] of [
    [429, "AI_QUOTA"],
    [402, "AI_QUOTA"],
    [400, "AI_CONFIGURATION"],
    [401, "AI_CONFIGURATION"],
    [403, "AI_CONFIGURATION"],
    [404, "AI_CONFIGURATION"],
  ]) {
    const fetch = mock.method(globalThis, "fetch", async () =>
      Response.json(
        {
          error: {
            status: "RESOURCE_EXHAUSTED",
            message: "test-secret-key private-photo-data private-hint",
          },
        },
        { status },
      ),
    );
    await assert.rejects(identifyCar("private-hint", photo), (error) => {
      assert(error instanceof IdentificationError);
      assert.equal(error.code, expected);
      assert.equal(error.upstreamStatus, status);
      assert.doesNotMatch(
        JSON.stringify(error.diagnostics()) + error.message,
        /test-secret-key|private-photo-data|private-hint/,
      );
      return true;
    });
    assert.equal(fetch.mock.callCount(), 1);
    fetch.mock.restore();
  }
});
test("temporary provider outage retries once and can recover", async () => {
  let attempts = 0;
  mock.method(globalThis, "fetch", async () =>
    ++attempts === 1 ? Response.json({ error: {} }, { status: 503 }) : gemini(),
  );
  assert.deepEqual(await identifyCar("", photo), car);
  assert.equal(attempts, 2);
});
test("timeout and network failures preserve their actual cause", async () => {
  const fetch = mock.method(globalThis, "fetch", async () => {
    throw new DOMException("private transport message", "TimeoutError");
  });
  await assert.rejects(identifyCar("", photo), {
    code: "AI_TIMEOUT",
    status: 504,
  });
  fetch.mock.restore();
  mock.method(globalThis, "fetch", async () => {
    throw TypeError("fetch failed");
  });
  await assert.rejects(identifyCar("", photo), {
    code: "AI_UNAVAILABLE",
    status: 503,
  });
});
test("a timeout while reading the provider response remains a timeout", async () => {
  const fetch = mock.method(globalThis, "fetch", async () => {
    const response = gemini();
    response.json = async () => {
      throw new DOMException("body timeout", "AbortError");
    };
    return response;
  });
  await assert.rejects(identifyCar("", photo), {
    code: "AI_TIMEOUT",
    status: 504,
  });
  assert.equal(fetch.mock.callCount(), 1);
});
test("malformed, incomplete, and invalid rarity answers cannot award points", async () => {
  let attempts = 0;
  mock.method(globalThis, "fetch", async () => {
    attempts++;
    return gemini({ ...car, rarity: 99 });
  });
  await assert.rejects(identifyCar("", photo), { code: "AI_RESPONSE" });
  assert.equal(attempts, 2);
});
test("a truncated answer can recover with a larger output allowance", async () => {
  const limits = [];
  mock.method(globalThis, "fetch", async (_url, init) => {
    limits.push(JSON.parse(init.body).generationConfig.maxOutputTokens);
    return limits.length === 1
      ? Response.json({
          candidates: [
            {
              content: { parts: [{ text: '{"valid":' }] },
              finishReason: "MAX_TOKENS",
            },
          ],
        })
      : gemini();
  });
  assert.deepEqual(await identifyCar("", photo), car);
  assert.deepEqual(limits, [2048, 4096]);
});
test("thinking summaries are excluded from the identification JSON", async () => {
  mock.method(globalThis, "fetch", async () =>
    Response.json({
      candidates: [
        {
          content: {
            parts: [
              { thought: true, text: "Internal reasoning" },
              { text: JSON.stringify(car) },
            ],
          },
        },
      ],
    }),
  );
  assert.deepEqual(await identifyCar("", photo), car);
});
test("blocked photos and unrecognized cars remain genuine failures", async () => {
  const fetch = mock.method(globalThis, "fetch", async () =>
    Response.json({ promptFeedback: { blockReason: "SAFETY" } }),
  );
  await assert.rejects(identifyCar("", photo), {
    code: "AI_BLOCKED",
    status: 422,
  });
  assert.equal(fetch.mock.callCount(), 1);
  fetch.mock.restore();
  mock.method(globalThis, "fetch", async () =>
    gemini({
      valid: false,
      make: "",
      model: "",
      generation_or_years: "",
      rarity: 1,
      why: "",
    }),
  );
  assert.equal((await identifyCar("", photo)).valid, false);
});
test("existing OpenAI and Anthropic image configurations still work", async () => {
  for (const provider of ["openai", "anthropic"]) {
    process.env.AI_PROVIDER = provider;
    const fetch = mock.method(globalThis, "fetch", async (_url, init) => {
      const content = JSON.parse(init.body).messages.at(-1).content;
      if (provider === "anthropic") {
        assert.equal(content[1].source.data, photo.data);
        return Response.json({
          content: [{ type: "text", text: JSON.stringify(car) }],
        });
      }
      assert.equal(
        content[1].image_url.url,
        `data:image/jpeg;base64,${photo.data}`,
      );
      return Response.json({
        choices: [{ message: { content: JSON.stringify(car) } }],
      });
    });
    assert.deepEqual(await identifyCar("", photo), car);
    fetch.mock.restore();
  }
});
