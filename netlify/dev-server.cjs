const http = require("http");
const fs = require("fs");
const path = require("path");

const root = __dirname;
const port = Number(process.env.PORT || 8080);
const types = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".sql": "text/plain",
};

http.createServer((req, res) => {
  const cleanPath = decodeURIComponent(req.url.split("?")[0]);
  let file = path.join(root, cleanPath === "/" ? "index.html" : cleanPath);

  if (!file.startsWith(root)) {
    file = path.join(root, "index.html");
  }

  fs.readFile(file, (err, data) => {
    if (err) {
      fs.readFile(path.join(root, "index.html"), (fallbackErr, fallbackData) => {
        res.writeHead(fallbackErr ? 404 : 200, { "Content-Type": "text/html" });
        res.end(fallbackErr ? "Not found" : fallbackData);
      });
      return;
    }
    res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" });
    res.end(data);
  });
}).listen(port, "127.0.0.1", () => {
  console.log(`UnityCare static app running at http://127.0.0.1:${port}`);
});
