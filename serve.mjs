import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("./", import.meta.url));
const port = Number(process.env.PORT ?? 5173);
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".pdf": "application/pdf",
  ".svg": "image/svg+xml",
};

createServer(async (request, response) => {
  try {
    const url = new URL(request.url, "http://localhost");
    const path = resolve(root, "." + decodeURIComponent(url.pathname || "/"));
    if ((path + sep !== root && !path.startsWith(root)) || !["GET", "HEAD"].includes(request.method)) {
      response.writeHead(404).end("Not found");
      return;
    }
    const file = (await stat(path)).isDirectory() ? resolve(path, "index.html") : path;
    const type = types[extname(file)];
    if (!type) {
      response.writeHead(404).end("Not found");
      return;
    }
    const { size } = await stat(file);
    response.writeHead(200, { "Content-Type": type, "Content-Length": size });
    if (request.method === "HEAD") {
      response.end();
      return;
    }
    createReadStream(file)
      .on("error", () => response.destroy())
      .pipe(response);
  } catch {
    response.writeHead(404).end("Not found");
  }
}).listen(port, "127.0.0.1", () => {
  console.log(`http://127.0.0.1:${port}/`);
});
