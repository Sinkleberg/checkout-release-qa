"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { CATALOG, DEPOTS, FEES, makeStore, quote } = require("./checkout.cjs");

const assets = new Map([
  ["/", ["index.html", "text/html; charset=UTF-8"]],
  ["/screen.css", ["screen.css", "text/css; charset=UTF-8"]],
  ["/screen.js", ["screen.js", "text/javascript; charset=UTF-8"]],
]);
const staticRoot = path.join(__dirname, "site");

async function bodyOf(request) {
  let size = 0;
  const parts = [];
  for await (const slice of request) {
    size += slice.length;
    if (size > 4096) throw new Error("Request exceeds fixture size.");
    parts.push(slice);
  }
  try {
    return JSON.parse(Buffer.concat(parts).toString("utf8"));
  } catch {
    throw new Error("Request body must be JSON.");
  }
}

function send(response, status, data, mime = "application/json; charset=UTF-8") {
  response.writeHead(status, {
    "Content-Type": mime, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'self'; base-uri 'none'; object-src 'none'; form-action 'self'; frame-ancestors 'none'",
  });
  response.end(mime.startsWith("application/") ? JSON.stringify(data) : data);
}

function cookieToken(request) {
  return request.headers.cookie?.split(";").map((s) => s.trim()).find((s) => s.startsWith("fixture_session="))?.slice(16);
}

async function start({ release = "fixed" } = {}) {
  if (!["before", "fixed"].includes(release)) throw new Error("Unknown release fixture.");
  const store = makeStore();
  let origin;
  const server = http.createServer(async (request, response) => {
    const url = new URL(request.url, "http://127.0.0.1");
    const file = assets.get(url.pathname);
    if ("GET" === request.method && file) {
      send(response, 200, fs.readFileSync(path.join(staticRoot, file[0])), file[1]);
      return;
    }
    const identity = store.identity(cookieToken(request));
    let result = { status: 404, body: { error: "Route not found." } };
    if (request.method === "POST" && request.headers.origin !== origin) {
      send(response, 403, { error: "This fixture accepts only same-origin browser writes." });
      return;
    }
    try {
      if ("GET" === request.method && url.pathname === "/api/context") {
        result = { status: 200, body: { identity, release, catalog: CATALOG, fees: FEES, depots: DEPOTS, quote: quote("pickup") } };
      } else if ("POST" === request.method && url.pathname === "/api/session") {
        const session = store.session((await bodyOf(request))?.actor);
        if (session) {
          response.setHeader("Set-Cookie", "fixture_session=" + session.token + "; HttpOnly; SameSite=Strict; Path=/");
          result = { status: 200, body: session.identity };
        } else result = { status: 400, body: { error: "Unknown demo role." } };
      } else if ("POST" === request.method && url.pathname === "/api/orders") {
        result = store.place(identity, await bodyOf(request), request.headers["idempotency-key"]);
      } else if ("GET" === request.method && url.pathname === "/api/dispatch") {
        result = store.queue(identity);
      } else {
        const readable = /^\/api\/orders\/(WS-[0-9]{5})$/.exec(url.pathname);
        const ready = /^\/api\/dispatch\/(WS-[0-9]{5})\/ready$/.exec(url.pathname);
        if ("GET" === request.method && readable) result = store.orderFor(identity, readable[1]);
        if ("POST" === request.method && ready) result = store.markReady(identity, ready[1]);
      }
    } catch (error) {
      result = { status: 400, body: { error: error.message } };
    }
    send(response, result.status, result.body);
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  origin = "http://127.0.0.1:" + server.address().port;
  return {
    origin, inspect: store.inspect,
    close: () => new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
      server.closeAllConnections();
    }),
  };
}

module.exports = { start };

if (require.main === module) {
  const release = process.argv[2] ?? "fixed";
  start({ release }).then(({ origin }) => console.log("Fictional checkout: " + origin)).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
