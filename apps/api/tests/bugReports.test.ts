import rateLimiter from '@convex-dev/rate-limiter/test';
import { convexTest } from 'convex-test';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import schema from '../convex/schema';

const modules = import.meta.glob('../convex/**/*.{ts,js}');
const secret = 'local-test-secret-long-enough-for-intake';
const payload = {
  project: 'bruhs-ai',
  attempt: '17dc8ee5-02ee-4dfa-9b6c-a595dad4a0a8',
  title: '  Settings freeze  ',
  happened: 'The Settings view stopped responding.',
};

function create() {
  const t = convexTest(schema, modules);
  rateLimiter.register(t);
  return {
    post: (fields: Record<string, unknown>, key = secret) =>
      t.fetch('/bug-reports', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, ...fields }),
      }),
    rows: () => t.run((ctx) => ctx.db.query('bugReports').collect()),
  };
}

beforeEach(() => vi.stubEnv('REPORT_INTAKE_SECRET', secret));
afterEach(() => vi.unstubAllEnvs());

describe('bug report storage', () => {
  it('commits one report across concurrent requests and rejects changed content for the same attempt', async () => {
    const t = create();
    const report = { version: '1.2.3+beta', platform: 'macos', steps: 'Open Settings.\r\nWait.' };
    const responses = await Promise.all([t.post(report), t.post(report), t.post(report)]);
    expect(responses.map((res) => res.status).sort()).toEqual([200, 200, 201]);
    expect((await t.post({ ...report, title: 'Changed title' })).status).toBe(409);
    const rows = await t.rows();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      ...payload,
      ...report,
      title: 'Settings freeze',
      steps: 'Open Settings.\nWait.',
    });
    expect(rows[0]).not.toHaveProperty('email');
  });

  it('rejects invalid and unauthenticated requests without saving anything', async () => {
    const t = create();
    expect((await t.post({}, 'wrong-key')).status).toBe(403);
    for (const invalid of [
      { title: '   ' },
      { happened: 'x'.repeat(4001) },
      { email: 'incorrect' },
      { version: '<invalid>' },
      { attempt: 'invalid' },
    ]) {
      expect((await t.post(invalid)).status).toBe(422);
    }
    expect(await t.rows()).toEqual([]);
  });

  it('limits new reports without preventing a prior success from being confirmed', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      const t = create();
      for (let index = 0; index < 40; index++) {
        const attempt = `17dc8ee5-02ee-4dfa-9b6c-${String(index).padStart(12, '0')}`;
        expect((await t.post({ attempt })).status).toBe(201);
      }
      const limited = await t.post({});
      expect(limited.status).toBe(429);
      expect(limited.headers.has('Retry-After')).toBe(true);
      expect((await t.post({ attempt: '17dc8ee5-02ee-4dfa-9b6c-000000000000' })).status).toBe(200);
      expect(await t.rows()).toHaveLength(40);
    } finally {
      vi.useRealTimers();
    }
  });
});
