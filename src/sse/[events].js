let clients = 0;

const headers = {
  "content-type": "text/event-stream; charset=utf-8",
  "cache-control": "no-cache",
};

/**
 * Streams server stats as Server-Sent Events.
 *
 * @param {import("../types").RouteProps} props
 */
export default function ({ request }) {
  // HEAD asks for the headers only. The server would wait for the end of the stream before
  // answering, but this one never ends.
  if (request.method === "HEAD") {
    return new Response(null, { headers });
  }

  const encoder = new TextEncoder();
  let timer;

  const stream = new ReadableStream({
    start(controller) {
      clients++;
      const push = () => {
        // Skip updates while the client doesn't read, so they don't pile up in memory.
        if (controller.desiredSize <= 0) {
          return;
        }
        const data = {
          time: new Date().toLocaleTimeString("en-GB"),
          uptime: Math.round(process.uptime()),
          memory: process.memoryUsage().heapUsed,
          clients,
        };
        controller.enqueue(encoder.encode(`event: stats\ndata: ${JSON.stringify(data)}\n\n`));
      };
      push();
      timer = setInterval(push, 1000);
    },
    // Called when the client disconnects.
    cancel() {
      clearInterval(timer);
      clients--;
    },
  });

  return new Response(stream, { headers });
}
