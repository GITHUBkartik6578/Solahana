import { afterEach, describe, expect, it, vi } from 'vitest';
import ApiError from '../utils/ApiError.js';
import { errorHandler, isPublicServer, showStack } from './errorMiddleware.js';

const run = (err) => {
  const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
  vi.spyOn(console, 'error').mockImplementation(() => {});
  errorHandler(err, {}, res, () => {});
  return { status: res.status.mock.calls[0][0], body: res.json.mock.calls[0][0] };
};
const setEnv = (nodeEnv, render) => {
  vi.stubEnv('NODE_ENV', nodeEnv);
  vi.stubEnv('RENDER', render);
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('error responses never leak internals on a public server', () => {
  it('Render with NODE_ENV=development: no stack, and a 500 hides the internal message', () => {
    setEnv('development', 'true');
    expect(isPublicServer()).toBe(true);
    expect(showStack()).toBe(false);
    const bad = run(new ApiError(400, 'Please enter a valid 10-digit mobile number.', ['phone: x']));
    expect(bad.status).toBe(400);
    expect(bad.body).not.toHaveProperty('stack');
    expect(bad.body.message).toBe('Please enter a valid 10-digit mobile number.');
    const crash = run(new Error('connect ECONNREFUSED mongodb://internal-host:27017'));
    expect(crash.status).toBe(500);
    expect(crash.body.message).toBe('Internal Server Error');
    expect(JSON.stringify(crash.body)).not.toMatch(/mongodb|ECONNREFUSED|\/opt\/render|at /);
  });
  it('NODE_ENV=production without Render: the same', () => {
    setEnv('production', '');
    expect(showStack()).toBe(false);
    const crash = run(new Error('secret driver text'));
    expect(crash.body).not.toHaveProperty('stack');
    expect(crash.body.message).toBe('Internal Server Error');
  });
  it('local development still gets the stack and the real message', () => {
    setEnv('development', '');
    expect(isPublicServer()).toBe(false);
    const crash = run(new Error('local detail'));
    expect(crash.body.message).toBe('local detail');
    expect(crash.body.stack).toContain('local detail');
  });
});
