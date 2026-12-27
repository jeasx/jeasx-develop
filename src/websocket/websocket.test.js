import assert from "node:assert/strict";
import { EventEmitter, once } from "node:events";
import { createServer } from "node:http";
import { connect } from "node:net";
import { test } from "node:test";
import { config } from "../@helpers/testServer";
import route from "./[socket]";
import { accept } from "./websocket";

const HANDSHAKE = [
  "GET / HTTP/1.1",
  "Host: localhost",
  "Connection: Upgrade",
  "Upgrade: websocket",
  "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==",
  "",
  "",
].join("\r\n");

/** A masked client frame. The mask is 0, so the payload stays readable. */
function clientFrame(opcode, text = "") {
  return Buffer.concat([
    Buffer.from([0x80 | opcode, 0x80 | text.length, 0, 0, 0, 0]),
    Buffer.from(text),
  ]);
}

/** A socket which only records what the server does with it. */
function fakeSocket() {
  const socket = Object.assign(new EventEmitter(), {
    written: /** @type {Buffer[]} */ ([]),
    writableLength: 0,
    ended: false,
    destroyed: false,
    write: (data) => socket.written.push(Buffer.from(data)),
    end: () => (socket.ended = true),
    destroy: () => (socket.destroyed = true),
    setNoDelay() {},
    setTimeout() {},
  });
  return socket;
}

function acceptFake(handlers = {}) {
  const socket = fakeSocket();
  const request = { headers: { "sec-websocket-key": "key" }, raw: { socket } };
  accept(/** @type {any} */ ({ request, reply: { hijack() {} } }), handlers);
  socket.written.length = 0; // Forget the handshake.
  return socket;
}

/** Asks the route for a connection. Returns the socket, or the Response if it is refused. */
function join({ ip = "1.1.1.1", origin = undefined } = {}) {
  const socket = fakeSocket();
  const request = {
    method: "GET",
    ip,
    headers: { host: "expo.example", origin, upgrade: "websocket", "sec-websocket-key": "key" },
    raw: { socket },
  };
  const refused = route(/** @type {any} */ ({ request, reply: { hijack() {} } }));
  return { socket, status: refused?.status };
}

/** Starts a server with the "upgrade" listener of jeasx.config.js, which calls the given route. */
async function listen(t, route) {
  const server = createServer();
  const fastify = {
    server,
    routing: route,
    register: () => fastify,
    addContentTypeParser: () => fastify,
  };
  config.FASTIFY_SERVER(/** @type {any} */ (fastify));
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  return /** @type {import("node:net").AddressInfo} */ (server.address()).port;
}

test("passes on messages and answers pings", () => {
  const messages = [];
  const socket = acceptFake({ onMessage: (text) => messages.push(text) });
  socket.emit("data", Buffer.concat([clientFrame(0x1, "hello"), clientFrame(0x9, "hi")]));
  assert.deepEqual(messages, ["hello"]);
  assert.deepEqual(socket.written, [Buffer.from([0x8a, 2, 0x68, 0x69])]);
});

test("doesn't answer pings of a client which doesn't read", () => {
  const socket = acceptFake();
  socket.writableLength = 64 * 1024;
  socket.emit("data", clientFrame(0x9, "hi"));
  assert.equal(socket.written.length, 0);
});

test("keeps no data after closing and cuts off the client", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let closed = 0;
  const socket = acceptFake({ maxPayload: 10, onClose: () => closed++ });
  socket.emit("data", clientFrame(0x1, "more than 10 bytes"));
  assert.equal(closed, 1);
  assert.equal(socket.ended, true);

  const chunk = Buffer.alloc(1024 * 1024);
  const before = process.memoryUsage().arrayBuffers;
  for (let i = 0; i < 32; i++) {
    socket.emit("data", chunk);
  }
  const grown = process.memoryUsage().arrayBuffers - before;
  assert.ok(grown < 8 * chunk.length, `${grown} bytes kept`);

  assert.equal(socket.destroyed, false);
  t.mock.timers.tick(2000);
  assert.equal(socket.destroyed, true);
  assert.equal(closed, 1);
});

test("drops a client which doesn't answer pings", (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });
  let closed = 0;
  const socket = acceptFake({ onClose: () => closed++ });
  t.mock.timers.tick(30_000);
  assert.deepEqual(socket.written, [Buffer.from([0x89, 0])]);

  // This one answers with a pong and stays.
  socket.emit("data", clientFrame(0xa));
  t.mock.timers.tick(30_000);
  assert.equal(socket.destroyed, false);

  // The next ping isn't answered.
  t.mock.timers.tick(30_000);
  assert.equal(socket.destroyed, true);
  assert.equal(closed, 1);
});

test("accepts only pages of this site", () => {
  assert.equal(join({ origin: "https://evil.example" }).status, 403);
  const { socket, status } = join({ origin: "https://expo.example" });
  assert.equal(status, undefined);
  socket.emit("close");
});

test("limits the connections per address", () => {
  const clients = Array.from({ length: 20 }, () => join());
  assert.ok(clients.every(({ status }) => status === undefined));
  assert.equal(join().status, 429);

  const other = join({ ip: "2.2.2.2" });
  assert.equal(other.status, undefined);

  // A free place can be taken again.
  clients[0].socket.emit("close");
  const next = join();
  assert.equal(next.status, undefined);
  [...clients, other, next].forEach(({ socket }) => socket.emit("close"));
});

test("notices a client which hangs up without a close frame", { timeout: 5000 }, async (t) => {
  /** @type {PromiseWithResolvers<void>} */
  const closed = Promise.withResolvers();
  const port = await listen(t, (raw) => {
    const request = { headers: raw.headers, raw };
    accept(/** @type {any} */ ({ request, reply: { hijack() {} } }), { onClose: closed.resolve });
  });
  const client = connect(port, "127.0.0.1", () => client.write(HANDSHAKE));
  t.after(() => client.destroy());
  await once(client, "data");
  client.end();
  await closed.promise;
});

test("survives a connection reset before the route answers", { timeout: 5000 }, async (t) => {
  const requested = Promise.withResolvers();
  // This route never answers, like a slow page.
  const port = await listen(t, (raw) => requested.resolve(raw.socket));
  const client = connect(port, "127.0.0.1", () => client.write(HANDSHAKE));
  t.after(() => client.destroy());
  const socket = await requested.promise;
  // Without a listener, emit() throws the error, which would crash the server.
  assert.doesNotThrow(() => socket.emit("error", new Error("read ECONNRESET")));
  assert.equal(socket.destroyed, true);
});
