// The site's own API: sign-in (Google), payments (Stripe), the contact form.
// The contract (.shipsite/plan/backend-contract.md): the tool itself is static
// JSON; these routes only serve the account, the "Remove ads" purchase and the
// contact form, each rate-limited per IP in D1.
import { createHash, createHmac, randomUUID, randomBytes, timingSafeEqual } from "node:crypto";

const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers } });

const sha256 = (text) => createHash("sha256").update(String(text)).digest("hex");
const nowSeconds = () => Math.floor(Date.now() / 1000);

function clientIp(request) {
  const cf = request.headers.get("cf-connecting-ip");
  return cf || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

/** Every object under `prefix` in an R2 bucket, a page at a time. */
async function* paginate(bucket, prefix, pageSize) {
  let cursor;
  do {
    const page = await bucket.list({ prefix, limit: pageSize, cursor });
    yield page;
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
}

/** Per-IP limiter: `max` hits per `windowSeconds`, counted in D1 so every isolate agrees. */
async function rateLimited(db, prefix, ip, max, windowSeconds) {
  const hit = `${prefix}:${sha256(ip).slice(0, 32)}`;
  const now = nowSeconds();
  await db.prepare("DELETE FROM rate_limits WHERE expires_at < ?").bind(now).run().catch(() => {});
  const row = await db.prepare("SELECT hits FROM rate_limits WHERE key = ?").bind(hit).first().catch(() => null);
  if (row && row.hits >= max) return true;
  await db
    .prepare("INSERT INTO rate_limits(key, hits, expires_at) VALUES(?, 1, ?) ON CONFLICT(key) DO UPDATE SET hits = hits + 1")
    .bind(hit, now + windowSeconds)
    .run()
    .catch(() => {});
  return false;
}

function paymentKey(env) {
  const preview = env.SHIPSITE_ENVIRONMENT === "preview";
  return preview ? env.PAYMENT_TEST_SECRET_KEY || env.PAYMENT_SECRET_KEY : env.PAYMENT_SECRET_KEY;
}

function stripe(env, method, path, form) {
  const key = paymentKey(env);
  if (!key) return null;
  const init = { method, headers: { Authorization: `Bearer ${key}`, "Stripe-Version": "2024-06-20" } };
  if (form) {
    init.body = new URLSearchParams(form);
    init.headers["Content-Type"] = "application/x-www-form-urlencoded";
  }
  return fetch(`https://api.stripe.com${path}`, init);
}

const SESSION_COOKIE = "minellion_session";
const SESSION_SECONDS = 60 * 60 * 24 * 30;

function readCookie(request, name) {
  for (const part of (request.headers.get("cookie") ?? "").split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return null;
}

async function currentUser(request, env) {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token || !env.DB) return null;
  const row = await env.DB.prepare("SELECT google_sub, email FROM auth_sessions WHERE token_hash = ? AND expires_at > ?")
    .bind(sha256(token), nowSeconds())
    .first()
    .catch(() => null);
  return row ? { sub: row.google_sub, email: row.email, token } : null;
}

async function entitlements(env, sub) {
  if (!sub || !env.DB) return { tier: "free", ads_removed: false };
  const row = await env.DB.prepare("SELECT ads_removed FROM pay_entitlements WHERE google_sub = ?").bind(sub).first().catch(() => null);
  const ads_removed = !!row?.ads_removed;
  return { tier: ads_removed ? "no-ads" : "free", ads_removed };
}

function siteUrl(request, env) {
  const origin = env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
  return origin.replace(/\/$/, "");
}

/** Returns true when `request` is an /api call this module answered. */
export async function handleApiRequest(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/$/, "") || "/";
  if (!path.startsWith("/api/")) return false;
  const method = request.method;
  const db = env.DB;

  // ---- auth ----
  if (path === "/api/auth/config" && method === "GET") {
    return json({ sign_in_ready: !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) });
  }

  if (path === "/api/auth/me" && method === "GET") {
    const user = await currentUser(request, env);
    const ent = await entitlements(env, user?.sub);
    return json({ signed_in: !!user, email: user?.email ?? null, ...ent });
  }

  if (path === "/api/auth/google/start" && method === "GET") {
    if (await rateLimited(db, "auth", clientIp(request), 20, 60)) return json({ error: "rate_limited" }, 429);
    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !db) {
      if (request.headers.get("accept")?.includes("text/html")) return Response.redirect(`${siteUrl(request, env)}/?sign_in=google_auth_not_configured`, 302);
      return json({ error: "google_auth_not_configured" }, 409);
    }
    const state = randomBytes(16).toString("hex");
    const redirect = `${siteUrl(request, env)}/api/auth/google/callback`;
    const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    authUrl.search = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: redirect, response_type: "code", scope: "openid email", state, prompt: "select_account" }).toString();
    await db.prepare("INSERT OR REPLACE INTO oauth_states(state, created_at) VALUES(?, ?)").bind(sha256(state), nowSeconds()).run().catch(() => {});
    const res = Response.redirect(authUrl.toString(), 302);
    res.headers.append("Set-Cookie", `minellion_oauth_state=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`);
    return res;
  }

  if (path === "/api/auth/google/callback" && method === "GET") {
    if (await rateLimited(db, "auth", clientIp(request), 20, 60)) return json({ error: "rate_limited" }, 429);
    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return json({ error: "google_auth_not_configured" }, 409);
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    const cookieState = readCookie(request, "minellion_oauth_state");
    if (!code || !state || state !== cookieState) return Response.redirect(`${siteUrl(request, env)}/?sign_in=state_mismatch`, 302);
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: `${siteUrl(request, env)}/api/auth/google/callback`, grant_type: "authorization_code" }),
    });
    if (!tokenRes.ok) return Response.redirect(`${siteUrl(request, env)}/?sign_in=token_failed`, 302);
    const tokens = await tokenRes.json();
    const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { Authorization: `Bearer ${tokens.access_token}` } });
    if (!infoRes.ok) return Response.redirect(`${siteUrl(request, env)}/?sign_in=userinfo_failed`, 302);
    const info = await infoRes.json();
    if (!info.sub) return Response.redirect(`${siteUrl(request, env)}/?sign_in=userinfo_failed`, 302);
    const token = randomBytes(32).toString("hex");
    await db.prepare("DELETE FROM auth_sessions WHERE expires_at < ?").bind(nowSeconds()).run().catch(() => {});
    await db.prepare("INSERT OR REPLACE INTO auth_sessions(token_hash, google_sub, email, expires_at) VALUES(?, ?, ?, ?)")
      .bind(sha256(token), info.sub, info.email ?? null, nowSeconds() + SESSION_SECONDS)
      .run();
    const res = Response.redirect(`${siteUrl(request, env)}/?sign_in=ok`, 302);
    res.headers.append("Set-Cookie", `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_SECONDS}`);
    res.headers.append("Set-Cookie", "minellion_oauth_state=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0");
    return res;
  }

  if (path === "/api/auth/logout" && method === "POST") {
    if (await rateLimited(db, "auth", clientIp(request), 20, 60)) return json({ error: "rate_limited" }, 429);
    const user = await currentUser(request, env);
    if (user) await db.prepare("DELETE FROM auth_sessions WHERE token_hash = ?").bind(sha256(user.token)).run().catch(() => {});
    const res = json({ ok: true });
    res.headers.append("Set-Cookie", `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
    return res;
  }

  // ---- payments ----
  if (path.startsWith("/api/pay/") && !paymentKey(env)) return json({ error: "payment_not_connected" }, 503);

  if (path === "/api/pay/checkout" && method === "GET") {
    if (await rateLimited(db, "pay", clientIp(request), 30, 60)) return json({ error: "rate_limited" }, 429);
    const plan = url.searchParams.get("plan") ?? "";
    if (plan !== "no-ads") return json({ error: "unknown_plan" }, 400);
    const user = await currentUser(request, env);
    if (!user) {
      if (request.headers.get("accept")?.includes("text/html")) return Response.redirect(`${siteUrl(request, env)}/api/auth/google/start?next=/pricing/`, 302);
      return json({ error: "sign_in_required" }, 401);
    }
    const price = env.STRIPE_PRICE_NO_ADS;
    const already = await entitlements(env, user.sub);
    if (already.ads_removed) return json({ error: "already_purchased" }, 409);
    const session = await stripe(env, "POST", "/v1/checkout/sessions", {
      mode: "payment",
      "success_url": `${siteUrl(request, env)}/api/pay/return?session_id={CHECKOUT_SESSION_ID}`,
      "cancel_url": `${siteUrl(request, env)}/pricing/`,
      "customer_email": user.email ?? "",
      "line_items[0][quantity]": "1",
      ...(price ? { "line_items[0][price]": price } : { "line_items[0][price_data][currency]": "usd", "line_items[0][price_data][unit_amount]": "500", "line_items[0][price_data][product_data][name]": "Remove ads on Minellion Answer Today" }),
      "metadata[google_sub]": user.sub,
      "metadata[shipsite_project_id]": env.SHIPSITE_PROJECT_ID ?? "",
      "metadata[shipsite_tier_id]": "no-ads",
    });
    if (!session?.ok) return json({ error: "checkout_failed" }, 502);
    const sessionData = await session.json();
    const orderId = randomUUID();
    await db.prepare("INSERT OR REPLACE INTO pay_orders(id, google_sub, stripe_session_id, status, created_at) VALUES(?, ?, ?, 'created', ?)")
      .bind(orderId, user.sub, sessionData.id, nowSeconds())
      .run();
    return Response.redirect(sessionData.url, 303);
  }

  if (path === "/api/pay/return" && method === "GET") {
    if (await rateLimited(db, "pay", clientIp(request), 30, 60)) return json({ error: "rate_limited" }, 429);
    const sessionId = url.searchParams.get("session_id") ?? "";
    const row = await db.prepare("SELECT id FROM pay_orders WHERE stripe_session_id = ?").bind(sessionId).first().catch(() => null);
    return json({ status: row ? "returned" : "unknown_session" });
  }

  if (path === "/api/pay/webhook" && method === "POST") {
    const secret = env.PAYMENT_WEBHOOK_SECRET;
    if (!secret) return json({ error: "webhook_not_configured" }, 503);
    const payload = await request.text();
    const sig = request.headers.get("stripe-signature") ?? "";
    let event;
    try {
      const parts = Object.fromEntries(sig.split(",").map((p) => p.split("=").map((s) => s.trim())));
      const expected = createHmac("sha256", secret);
      const signed = `${parts.t}.${payload}`;
      expected.update(signed);
      const got = parts.v1 ?? "";
      const want = expected.digest();
      const gotBuf = Buffer.from(got, "hex");
      if (gotBuf.length !== want.length || !timingSafeEqual(gotBuf, want)) throw new Error("bad_signature");
      event = JSON.parse(payload);
    } catch {
      return json({ error: "invalid_signature" }, 400);
    }
    const seen = await db.prepare("SELECT 1 AS seen FROM webhook_events WHERE id = ?").bind(event.id).first().catch(() => null);
    if (seen) return json({ received: true, duplicate: true });
    await db.prepare("INSERT OR IGNORE INTO webhook_events(id, created_at) VALUES(?, ?)").bind(event.id, nowSeconds()).run();
    if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
      const session = event.data?.object ?? {};
      const sub = session.metadata?.google_sub;
      if (sub) {
        await db.prepare("INSERT OR REPLACE INTO pay_entitlements(google_sub, ads_removed, purchased_at) VALUES(?, 1, ?)").bind(sub, nowSeconds()).run();
        await db.prepare("UPDATE pay_orders SET status = 'paid' WHERE stripe_session_id = ?").bind(session.id ?? "").run();
      }
    } else if (event.type === "charge.refunded") {
      const session = event.data?.object?.metadata ?? {};
      const sub = session.google_sub;
      if (sub) await db.prepare("DELETE FROM pay_entitlements WHERE google_sub = ?").bind(sub).run();
    }
    return json({ received: true });
  }

  if (path === "/api/pay/plan" && method === "GET") {
    const user = await currentUser(request, env);
    return json(await entitlements(env, user?.sub));
  }

  if (path === "/api/pay/portal" && method === "GET") {
    if (!db) return json({ error: "store_unavailable" }, 503);
    if (await rateLimited(db, "pay", clientIp(request), 30, 60)) return json({ error: "rate_limited" }, 429);
    const user = await currentUser(request, env);
    if (!user) return json({ error: "sign_in_required" }, 401);
    const order = await db.prepare("SELECT stripe_session_id FROM pay_orders WHERE google_sub = ? AND status = 'paid' ORDER BY created_at DESC LIMIT 1").bind(user.sub).first().catch(() => null);
    if (!order) return json({ error: "no_purchase_found" }, 404);
    const sessionRes = await stripe(env, "GET", `/v1/checkout/sessions/${order.stripe_session_id}`);
    if (!sessionRes?.ok) return json({ error: "no_purchase_found" }, 404);
    const session = await sessionRes.json();
    if (!session.customer) return json({ error: "no_purchase_found" }, 404);
    const portalRes = await stripe(env, "POST", "/v1/billing_portal/sessions", { customer: session.customer, return_url: `${siteUrl(request, env)}/pricing/` });
    if (!portalRes?.ok) return json({ error: "portal_failed" }, 502);
    const portal = await portalRes.json();
    return Response.redirect(portal.url, 303);
  }

  // ---- contact ----
  if (path === "/api/_site/contact" && method === "POST") {
    const ip = clientIp(request);
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "invalid_json" }, 400);
    }
    const email = String(body?.email ?? "").trim();
    const message = String(body?.message ?? "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "invalid_email" }, 400);
    if (message.length < 10) return json({ error: "message_too_short" }, 400);
    if (!db) {
      // No D1 on this Worker (the account is at its free D1 limit): the same
      // record and the same per-IP limit are kept as objects in the R2 bucket
      // CONTACT_STORE, one folder per IP hash and hour.
      const store = env.CONTACT_STORE;
      if (!store) return json({ error: "store_unavailable" }, 503);
      const ipHash = sha256(ip).slice(0, 32);
      const now = nowSeconds();
      const prefix = `contact/${Math.floor(now / 3600)}/${ipHash}/`;
      let hits = 0;
      let dup = false;
      try {
        for (const page of paginate(store, prefix, 50)) {
          for (const obj of page.objects ?? []) {
            hits += 1;
            if (now - Number(obj.customMetadata?.created_at ?? 0) < 600 && obj.customMetadata?.fingerprint === sha256(`${email}\n${message}`)) dup = true;
          }
        }
      } catch {}
      if (hits >= 5) return json({ error: "rate_limited" }, 429);
      if (!dup) {
        try {
          await store.put(`${prefix}${now}-${randomUUID()}.json`, JSON.stringify({ email, message, created_at: now }), {
            customMetadata: { created_at: String(now), fingerprint: sha256(`${email}\n${message}`) },
          });
        } catch {
          return json({ error: "store_unavailable" }, 503);
        }
      }
      return json({ sent: true });
    }
    const ipHash = sha256(ip).slice(0, 32);
    const recent = await db.prepare("SELECT 1 AS dup FROM shipsite_contact_messages WHERE email = ? AND message = ? AND created_at > ?").bind(email, message, nowSeconds() - 600).first().catch(() => null);
    if (!recent) await db.prepare("INSERT INTO shipsite_contact_messages(email, message, ip_hash, created_at) VALUES(?, ?, ?, ?)").bind(email, message, ipHash, nowSeconds()).run();
    return json({ sent: true });
  }

  // ---- events ----
  // The site's event record (owner-accounts.md, Events): anonymous counts, one
  // row per event. checkout and purchase are written by the payment flow only.
  if (path === "/api/_site/events" && method === "POST") {
    const allowed = ["page_view", "task_start", "task_complete", "export", "archive_open", "answer_report", "checkout", "purchase"];
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "invalid_json" }, 400);
    }
    const name = String(body?.name ?? "");
    if (!allowed.includes(name)) return json({ error: "unknown_event" }, 400);
    const path0 = String(body?.path ?? "/").slice(0, 512) || "/";
    // Properties are counts and flags only: a string is cut, anything nested or long is dropped.
    const rawProps = body?.props && typeof body.props === "object" && !Array.isArray(body.props) ? body.props : {};
    const props = {};
    let size = 0;
    for (const [k, v] of Object.entries(rawProps).slice(0, 20)) {
      const val = typeof v === "number" || typeof v === "boolean" ? v : typeof v === "string" ? v.slice(0, 64) : null;
      if (val === null || !/^[a-z_]{1,40}$/i.test(k)) continue;
      props[k] = val;
      size += k.length + String(val).length;
      if (size > 1000) break;
    }
    const id = `evt_${randomUUID().replace(/-/g, "").slice(0, 16)}`;
    const occurred = nowSeconds();
    if (db) {
      if (await rateLimited(db, "events", clientIp(request), 120, 60)) return json({ error: "rate_limited" }, 429);
      try {
        await db.prepare("INSERT INTO shipsite_events(id, name, path, props, occurred_at) VALUES(?, ?, ?, ?, ?)").bind(id, name, path0, JSON.stringify(props), occurred).run();
      } catch {
        // A database that is bound but has no shipsite_events table yet (a local run before
        // its migrations) never turns the visit's measurement into an error.
        return json({ ok: true, stored: false });
      }
      return json({ ok: true });
    }
    // No D1 on this Worker (the account is at its free D1 limit): the same row is kept
    // as one small object per day under events/ in the R2 bucket CONTACT_STORE.
    const store = env.CONTACT_STORE;
    // With no store bound at all (a local run) the count is dropped, never an error: a
    // visit's own measurement must not fail the action it measures.
    if (!store) return json({ ok: true, stored: false });
    try {
      await store.put(`events/${new Date(occurred * 1000).toISOString().slice(0, 10)}/${id}.json`, JSON.stringify({ id, name, path: path0, props, occurred_at: occurred }), { customMetadata: { name } });
    } catch {
      return json({ ok: true, stored: false });
    }
    return json({ ok: true });
  }

  return json({ error: "not_found" }, 404);
}
