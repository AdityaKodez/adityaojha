import assert from "node:assert/strict";
import { after, afterEach, before, describe, it } from "node:test";

type SponsorStoreModule = typeof import("@/lib/sponsor-store");

function buildMinimalPng(width = 1, height = 1): Uint8Array {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const ihdr = [
    0x00, 0x00, 0x00, 0x0d,
    0x49, 0x48, 0x44, 0x52,
    (width >>> 24) & 0xff, (width >>> 16) & 0xff, (width >>> 8) & 0xff, width & 0xff,
    (height >>> 24) & 0xff, (height >>> 16) & 0xff, (height >>> 8) & 0xff, height & 0xff,
    0x08, 0x02, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00,
  ];
  const idat = [
    0x00, 0x00, 0x00, 0x01,
    0x49, 0x44, 0x41, 0x54,
    0x78,
    0x00, 0x00, 0x00, 0x00,
  ];
  const iend = [
    0x00, 0x00, 0x00, 0x00,
    0x49, 0x45, 0x4e, 0x44,
    0xae, 0x42, 0x60, 0x82,
  ];
  return new Uint8Array([...sig, ...ihdr, ...idat, ...iend]);
}

function buildMinimalJpeg(width = 1, height = 1): Uint8Array {
  return new Uint8Array([
    0xff, 0xd8,
    0xff, 0xc0, 0x00, 0x0b, 0x08,
    (height >>> 8) & 0xff, height & 0xff,
    (width >>> 8) & 0xff, width & 0xff,
    0x01, 0x01, 0x11, 0x00,
    0xff, 0xda, 0x00, 0x02,
    0x00,
    0xff, 0xd9,
  ]);
}

function buildMinimalWebp(): Uint8Array {
  return new Uint8Array([
    0x52, 0x49, 0x46, 0x46, // RIFF
    0x10, 0x00, 0x00, 0x00, // riffSize = 16
    0x57, 0x45, 0x42, 0x50, // WEBP
    0x56, 0x50, 0x38, 0x20, // VP8
    0x04, 0x00, 0x00, 0x00, // chunkSize = 4
    0x00, 0x00, 0x00, 0x00, // payload
  ]);
}

function buildMinimalGif(width = 1, height = 1): Uint8Array {
  return new Uint8Array([
    0x47, 0x49, 0x46, 0x38, 0x39, 0x61, // GIF89a
    width & 0xff, (width >>> 8) & 0xff,
    height & 0xff, (height >>> 8) & 0xff,
    0x00, 0x00, 0x00,
    0x3b, // trailer
  ]);
}

describe("lib/sponsor-store", () => {
  const originalToken = process.env.SPONSOR_GITHUB_TOKEN;
  const originalFetch = globalThis.fetch;
  let store: SponsorStoreModule;

  before(async () => {
    process.env.SPONSOR_GITHUB_TOKEN = "test-sponsor-token";
    store = await import("@/lib/sponsor-store");
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  after(() => {
    globalThis.fetch = originalFetch;
    if (originalToken === undefined) {
      delete process.env.SPONSOR_GITHUB_TOKEN;
    } else {
      process.env.SPONSOR_GITHUB_TOKEN = originalToken;
    }
  });

  it("detectImageContentType accepts valid PNG, JPEG, WebP, and GIF buffers", () => {
    assert.equal(store.detectImageContentType(buildMinimalPng()), "image/png");
    assert.equal(store.detectImageContentType(buildMinimalJpeg()), "image/jpeg");
    assert.equal(store.detectImageContentType(buildMinimalWebp()), "image/webp");
    assert.equal(store.detectImageContentType(buildMinimalGif()), "image/gif");
  });

  it("detectImageContentType rejects truncated, prefix-only, zero-dimension, and spoofed SVG/HTML payloads", () => {
    const pngPrefixOnly = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    // 46 bytes (>= 45 min-length guard) with IEND stripped so the PNG chunk walk rejects it.
    const truncatedPng = buildMinimalPng().slice(0, -12);
    const zeroDimPng = buildMinimalPng(0, 1);
    const jpegPrefixOnly = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    // 20 bytes (>= 16 min-length guard) with EOI stripped so the SOS/EOI scan rejects it.
    const truncatedJpeg = buildMinimalJpeg().slice(0, -2);
    // 22 bytes (>= 20 min-length guard) where declared RIFF payload (24) exceeds buffer length.
    const truncatedWebp = buildMinimalWebp().slice(0, 22);
    // 14 bytes (>= 14 min-length guard) with a non-0x3b final byte so the trailer check rejects it.
    const gifMissingTrailer = new Uint8Array(buildMinimalGif());
    gifMissingTrailer[gifMissingTrailer.length - 1] = 0x00;
    const spoofedSvg = new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>");
    const spoofedHtml = new TextEncoder().encode("<!doctype html><html><body>hi</body></html>");

    assert.equal(store.detectImageContentType(pngPrefixOnly), null);
    assert.equal(store.detectImageContentType(truncatedPng), null);
    assert.equal(store.detectImageContentType(zeroDimPng), null);
    assert.equal(store.detectImageContentType(jpegPrefixOnly), null);
    assert.equal(store.detectImageContentType(truncatedJpeg), null);
    assert.equal(store.detectImageContentType(truncatedWebp), null);
    assert.equal(store.detectImageContentType(gifMissingTrailer), null);
    assert.equal(store.detectImageContentType(spoofedSvg), null);
    assert.equal(store.detectImageContentType(spoofedHtml), null);
  });

  it("isValidPaymentId validates format and max length", () => {
    assert.equal(store.isValidPaymentId("pay_0NnVTVxfMVfkEoLNcqhwx"), true);
    assert.equal(store.isValidPaymentId("pay_"), false);
    assert.equal(store.isValidPaymentId("../etc/passwd"), false);
    assert.equal(store.isValidPaymentId("pay_" + "a".repeat(100)), false);
  });

  it("putFileWithRetry re-reads and re-merges on 409 conflict", async () => {
    const remoteStates = [
      { contentBase64: Buffer.from(JSON.stringify([{ id: "s1" }])).toString("base64"), sha: "sha-1" },
      { contentBase64: Buffer.from(JSON.stringify([{ id: "s1" }, { id: "s2" }])).toString("base64"), sha: "sha-2" },
    ];
    let readCount = 0;
    let writeCount = 0;
    let finalWrittenJson = "";

    const result = await store.putFileWithRetry(
      "config/sponsors.generated.json",
      ({ contentBase64 }) => {
        const items = JSON.parse(
          Buffer.from(contentBase64 ?? "", "base64").toString("utf-8"),
        ) as Array<{ id: string }>;
        const merged = [...items, { id: "s3" }];
        return {
          action: "write",
          contentBase64: Buffer.from(JSON.stringify(merged)).toString("base64"),
          message: "merge s3",
        };
      },
      {
        readFile: async () => remoteStates[readCount++] ?? null,
        writeFile: async (_path, contentBase64, sha) => {
          writeCount += 1;
          if (writeCount === 1) {
            assert.equal(sha, "sha-1");
            return { ok: false, conflict: true, status: 409 };
          }
          assert.equal(sha, "sha-2");
          finalWrittenJson = Buffer.from(contentBase64, "base64").toString("utf-8");
          return { ok: true, sha: "sha-3" };
        },
      },
    );

    assert.deepEqual(result, { status: "committed", sha: "sha-3" });
    assert.equal(readCount, 2);
    assert.equal(writeCount, 2);
    assert.deepEqual(JSON.parse(finalWrittenJson), [{ id: "s1" }, { id: "s2" }, { id: "s3" }]);
  });

  it("putFileWithRetry aborts cleanly without writing on duplicate", async () => {
    let writeCalls = 0;

    const result = await store.putFileWithRetry<"duplicate">(
      "config/sponsors.generated.json",
      () => ({ action: "abort", result: "duplicate" }),
      {
        readFile: async () => ({ contentBase64: "W10=", sha: "sha-1" }),
        writeFile: async () => {
          writeCalls += 1;
          return { ok: true, sha: "sha-2" };
        },
      },
    );

    assert.deepEqual(result, { status: "aborted", result: "duplicate" });
    assert.equal(writeCalls, 0);
  });

  it("putFileWithRetry does not retry on non-conflict 500 error", async () => {
    let readCalls = 0;
    let writeCalls = 0;

    const result = await store.putFileWithRetry(
      "config/sponsors.generated.json",
      () => ({ action: "write", contentBase64: "W10=", message: "test" }),
      {
        readFile: async () => {
          readCalls += 1;
          return { contentBase64: "W10=", sha: "sha-1" };
        },
        writeFile: async () => {
          writeCalls += 1;
          return { ok: false, conflict: false, status: 500 };
        },
      },
    );

    assert.deepEqual(result, { status: "failed" });
    assert.equal(readCalls, 1);
    assert.equal(writeCalls, 1);
  });

  it("commitSponsor fails closed when GitHub returns 200 without string content", async () => {
    const methods: string[] = [];

    globalThis.fetch = (async (_input: string | URL | Request, init?: RequestInit) => {
      methods.push(init?.method ?? "GET");
      return new Response(JSON.stringify({ sha: "sha-1", size: 2_000_000 }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as typeof fetch;

    const result = await store.commitSponsor({
      paymentId: "pay_MalformedTest123",
      name: "Test Supporter",
      date: "2026-12-09",
    });

    assert.equal(result, null);
    assert.deepEqual(methods, ["GET"]);
  });

  it("commitLogo uses a request-unique path and retries on 409 conflict", async () => {
    const requestedUrls: string[] = [];
    let putAttempts = 0;

    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      const method = init?.method ?? "GET";
      requestedUrls.push(`${method} ${url}`);

      if (method === "GET") {
        if (putAttempts === 0) {
          return new Response(null, { status: 404 });
        }
        return new Response(
          JSON.stringify({ sha: "existing-sha", content: Buffer.from("old").toString("base64") }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }

      putAttempts += 1;
      if (putAttempts === 1) {
        return new Response(JSON.stringify({ message: "conflict" }), { status: 409 });
      }
      return new Response(JSON.stringify({ content: { sha: "committed-logo-sha" } }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as typeof fetch;

    const first = await store.commitLogo("pay_LogoTest123", Buffer.from(buildMinimalPng()), "image/png");
    assert.ok(first);
    assert.match(first.publicPath, /^\/sponsors\/pay_LogoTest123-[a-f0-9]{12}\.png$/);
    assert.equal(first.repoPath, `public${first.publicPath}`);
    assert.equal(first.sha, "committed-logo-sha");
    assert.equal(putAttempts, 2);
    assert.equal(requestedUrls.filter((entry) => entry.startsWith("PUT ")).length, 2);

    // Second upload for the same paymentId must produce a distinct request-unique path.
    putAttempts = 1; // succeed immediately on first PUT
    const second = await store.commitLogo("pay_LogoTest123", Buffer.from(buildMinimalPng()), "image/png");
    assert.ok(second);
    assert.notEqual(second.publicPath, first.publicPath);
  });
});
