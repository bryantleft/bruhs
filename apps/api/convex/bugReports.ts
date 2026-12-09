import { v } from 'convex/values';
import { internal } from './_generated/api';
import { httpAction, internalMutation } from './_generated/server';
import { rateLimiter } from './limits';

const MAX_BODY_BYTES = 32 * 1024;
const PROJECT = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ATTEMPT = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;
const METADATA = /^[a-z0-9 ._+()-]+$/i;
const fields = {
  title: v.string(),
  happened: v.string(),
  steps: v.optional(v.string()),
  email: v.optional(v.string()),
  version: v.optional(v.string()),
  platform: v.optional(v.string()),
};
const saveResult = v.union(
  v.literal('created'),
  v.literal('duplicate'),
  v.literal('conflict'),
  v.object({ retryAfter: v.number() }),
);

export const save = internalMutation({
  args: { project: v.string(), attempt: v.string(), report: v.object(fields) },
  returns: saveResult,
  handler: async (ctx, { project, attempt, report }): Promise<typeof saveResult.type> => {
    const existing = await ctx.db
      .query('bugReports')
      .withIndex('by_project_attempt', (q) => q.eq('project', project).eq('attempt', attempt))
      .unique();
    if (existing) {
      const same = (Object.keys(fields) as (keyof typeof fields)[]).every(
        (field) => existing[field] === report[field],
      );
      return same ? 'duplicate' : 'conflict';
    }

    // The lookup, rate-limit charge and insertion commit together. Concurrent
    // submissions racing on an empty index range are retried by Convex.
    const limit = await rateLimiter.limit(ctx, 'bugReport');
    if (!limit.ok) return { retryAfter: limit.retryAfter };
    await ctx.db.insert('bugReports', { project, attempt, ...report });
    return 'created';
  },
});

function reply(
  status: number,
  body: { message: string } | { saved: true },
  headers?: Record<string, string>,
): Response {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

// The Vercel function authenticates with a high-entropy server-only secret.
function authorized(request: Request, secret: string): boolean {
  const expected = `Bearer ${secret}`;
  const actual = request.headers.get('authorization');
  if (!actual || actual.length !== expected.length) return false;
  let difference = 0;
  for (let index = 0; index < expected.length; index++) {
    difference |= actual.charCodeAt(index) ^ expected.charCodeAt(index);
  }
  return difference === 0;
}

function field(value: unknown, max: number): string | null {
  if (value === undefined) return '';
  if (
    typeof value !== 'string' ||
    value.length > max ||
    // biome-ignore lint/suspicious/noControlCharactersInRegex: reject control bytes except tabs and line breaks
    /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u.test(value)
  ) {
    return null;
  }
  return value.trim().replace(/\r\n?/g, '\n');
}

export const submit = httpAction(async (ctx, request) => {
  const secret = process.env.REPORT_INTAKE_SECRET;
  if (!secret || secret.length < 32) {
    console.error('Set REPORT_INTAKE_SECRET to enable bug report storage.');
    return reply(503, { message: 'Reporting is temporarily unavailable.' });
  }
  if (!authorized(request, secret)) return reply(403, { message: 'Access denied.' });

  let body: unknown;
  try {
    const bytes = await request.arrayBuffer();
    if (bytes.byteLength > MAX_BODY_BYTES) return reply(413, { message: 'This report is too large.' });
    body = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    return reply(400, { message: 'This report could not be read.' });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return reply(400, { message: 'This report could not be read.' });
  }

  const values = body as Record<string, unknown>;
  const { project, attempt } = values;
  if (typeof project !== 'string' || project.length > 64 || !PROJECT.test(project)) {
    return reply(422, { message: 'Choose a valid project.' });
  }
  if (typeof attempt !== 'string' || !ATTEMPT.test(attempt)) {
    return reply(422, { message: 'Reopen the form and try sending your report again.' });
  }

  const title = field(values.title, 120);
  const happened = field(values.happened, 4000);
  const steps = field(values.steps, 4000);
  const email = field(values.email, 254);
  const version = field(values.version, 64);
  const platform = field(values.platform, 40);
  if (!title || /[\n\t]/.test(title) || !happened || steps === null) {
    return reply(422, {
      message: 'Enter a short title and describe what happened. Check the character limits.',
    });
  }
  if (email === null || (email && !/^[^\s@<>]+@[^\s@<>.]+(?:\.[^\s@<>.]+)+$/.test(email))) {
    return reply(422, { message: 'Enter a valid contact email or leave it blank.' });
  }
  if (
    version === null ||
    platform === null ||
    (version && !METADATA.test(version)) ||
    (platform && !METADATA.test(platform))
  ) {
    return reply(422, { message: 'Reopen the form to refresh the app version and platform.' });
  }

  const result = await ctx.runMutation(internal.bugReports.save, {
    project,
    attempt: attempt.toLowerCase(),
    report: {
      title,
      happened,
      steps: steps || undefined,
      email: email || undefined,
      version: version || undefined,
      platform: platform || undefined,
    },
  });
  if (result === 'created') return reply(201, { saved: true });
  if (result === 'duplicate') return reply(200, { saved: true });
  if (result === 'conflict') {
    return reply(409, {
      message: 'We already saved your earlier report. Reload this page to send a new report.',
    });
  }
  return reply(
    429,
    { message: 'Reporting is busy. Wait a moment and try again.' },
    {
      'Retry-After': String(Math.ceil(result.retryAfter / 1000)),
    },
  );
});
