/**
 * How many reverse proxies in front of the app to trust when working out a visitor's IP (Express "trust proxy").
 * On a hosted server (NODE_ENV=production, or Render, which sets RENDER) the visitor's IP is only visible through the
 * proxies' X-Forwarded-For header, so the rate limiters need it; locally nothing is trusted, so a spoofed header can
 * never change req.ip. TRUST_PROXY_HOPS sets the count (whole number, 1-10); anything else falls back to 1.
 */
export function trustProxyHops(env = process.env) {
  const hosted = env.NODE_ENV === 'production' || Boolean(env.RENDER);
  if (!hosted) return 0;
  const hops = Number(env.TRUST_PROXY_HOPS);
  return Number.isInteger(hops) && hops >= 1 && hops <= 10 ? hops : 1;
}
