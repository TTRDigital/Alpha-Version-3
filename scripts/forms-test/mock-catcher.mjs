// Local request catcher standing in for GoHighLevel and TTR OS during the form tests (127.0.0.1:4010 only).
// Every request is appended to the log file given as the first argument, one JSON line each.
import http from "node:http";
import fs from "node:fs";

const log = process.argv[2];
http
  .createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      fs.appendFileSync(log, JSON.stringify({ path: req.url, ct: req.headers["content-type"], origin: req.headers.origin, body }) + "\n");
      res.writeHead(200, { "content-type": "application/json" });
      res.end('{"ok":true}');
    });
  })
  .listen(4010, "127.0.0.1");
