import { describe, expect, it } from 'vitest';
import express from 'express';
import { trustProxyHops } from './trustProxy.js';

describe('trustProxyHops', () => {
  it('trusts nothing on a local machine', () => {
    expect(trustProxyHops({ NODE_ENV: 'development' })).toBe(0);
    expect(trustProxyHops({})).toBe(0);
  });
  it('trusts the configured hops on Render even when NODE_ENV says development', () => {
    expect(trustProxyHops({ NODE_ENV: 'development', RENDER: 'true', TRUST_PROXY_HOPS: '2' })).toBe(2);
    expect(trustProxyHops({ NODE_ENV: 'production', TRUST_PROXY_HOPS: '3' })).toBe(3);
  });
  it('falls back to 1 for a missing, zero, negative or odd value', () => {
    ['', '0', '-1', 'abc', '1.5', '99', undefined].forEach((v) => expect(trustProxyHops({ RENDER: 'true', TRUST_PROXY_HOPS: v }), String(v)).toBe(1));
  });
  it('with 1 hop, req.ip is the address the last proxy saw, so a spoofed header cannot choose it', async () => {
    const app = express();
    app.set('trust proxy', 1);
    let ip;
    app.get('/', (req, res) => {
      ip = req.ip;
      res.end();
    });
    const server = app.listen(0);
    const { port } = server.address();
    await fetch(`http://127.0.0.1:${port}/`, { headers: { 'X-Forwarded-For': '6.6.6.6, 203.0.113.5' } });
    server.close();
    expect(ip).toBe('203.0.113.5');
  });
});
