import http from "node:http";

const port = Number(process.env.PORT || 4000);

const server = http.createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ status: "ok", service: "maison-artisan-api", mode: "local-health" }));
    return;
  }

  res.writeHead(404, { "content-type": "application/json" });
  res.end(JSON.stringify({ error: "NOT_FOUND", message: "Run the full API with npm for application routes." }));
});

server.listen(port, () => {
  console.log(`Maison Artisan local health server listening on http://localhost:${port}/health`);
});
