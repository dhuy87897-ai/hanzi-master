import { beforeEach, describe, expect, it } from "vitest";

import { clientIp, hit, limitByIp, resetRateLimits } from "@/server/rate-limit";

const rule = { limit: 3, windowMs: 60_000 };

describe("rate limit", () => {
  beforeEach(() => resetRateLimits());

  it("cho phep den dung gioi han roi chan", () => {
    const now = 1_000_000;
    expect(hit("k", rule, now).ok).toBe(true);
    expect(hit("k", rule, now).ok).toBe(true);
    expect(hit("k", rule, now).ok).toBe(true);
    const blocked = hit("k", rule, now + 1_000);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterSec).toBe(59);
  });

  it("mo lai sau khi het cua so", () => {
    const now = 1_000_000;
    for (let i = 0; i < 4; i++) hit("k", rule, now);
    expect(hit("k", rule, now + 60_000).ok).toBe(true);
  });

  it("moi khoa dem rieng", () => {
    const now = 1_000_000;
    for (let i = 0; i < 4; i++) hit("a", rule, now);
    expect(hit("b", rule, now).ok).toBe(true);
  });

  it("lay IP tu x-forwarded-for", () => {
    const req = new Request("http://x", { headers: { "x-forwarded-for": "1.2.3.4, 10.0.0.1" } });
    expect(clientIp(req)).toBe("1.2.3.4");
    expect(clientIp(new Request("http://x"))).toBe("unknown");
  });

  it("limitByIp tra 429 kem Retry-After", async () => {
    const req = new Request("http://x", { headers: { "x-forwarded-for": "9.9.9.9" } });
    for (let i = 0; i < 3; i++) expect(limitByIp(req, "t", rule)).toBeNull();
    const res = limitByIp(req, "t", rule);
    expect(res?.status).toBe(429);
    expect(res?.headers.get("Retry-After")).toBeTruthy();
  });
});
