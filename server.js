import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { networkInterfaces } from "node:os";

const files = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/index.html", ["index.html", "text/html; charset=utf-8"]],
  ["/style.css", ["style.css", "text/css; charset=utf-8"]],
  ["/app.js", ["app.js", "text/javascript; charset=utf-8"]],
  ["/game.js", ["game.js", "text/javascript; charset=utf-8"]],
  ["/vehicle.js", ["vehicle.js", "text/javascript; charset=utf-8"]],
  ["/track.js", ["track.js", "text/javascript; charset=utf-8"]],
  ["/render.js", ["render.js", "text/javascript; charset=utf-8"]],
  ["/tuning.js", ["tuning.js", "text/javascript; charset=utf-8"]],
  ["/guidance.js", ["guidance.js", "text/javascript; charset=utf-8"]],
  ["/copy.js", ["copy.js", "text/javascript; charset=utf-8"]],
  ["/garage.js", ["garage.js", "text/javascript; charset=utf-8"]],
]);

const port = Number(process.env.PORT ?? 4173);
createServer(async (request, response) => {
  const file = files.get((request.url ?? "").split("?")[0]);
  if (!file) {
    response.writeHead(404).end("Not found");
    return;
  }
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }
  try {
    const body = await readFile(new URL(`./public/${file[0]}`, import.meta.url));
    response.writeHead(200, {
      "Content-Type": file[1],
      "Content-Length": body.length,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    }).end(request.method === "HEAD" ? undefined : body);
  } catch {
    response.writeHead(500).end("Asset unavailable");
  }
}).listen(port, "0.0.0.0", () => {
  console.log(`Salt Run: http://localhost:${port}/`);
  for (const entries of Object.values(networkInterfaces())) {
    for (const address of entries ?? []) {
      if (address.family === "IPv4" && !address.internal) {
        console.log(`LAN: http://${address.address}:${port}/`);
      }
    }
  }
});
