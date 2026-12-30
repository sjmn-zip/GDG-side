// D 담당: 로컬 확인용 서버 (npm run dev). 배포할 때는 쓰이지 않는다.

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { POST } from "./api/judge.js";

const PORT = 3000;
const TYPES = {
  html: "text/html",
  js: "text/javascript",
  css: "text/css",
  png: "image/png",
  jpg: "image/jpeg",
  svg: "image/svg+xml",
  webp: "image/webp",
};

try {
  process.loadEnvFile(new URL(".env.local", import.meta.url));
} catch {
  console.log(".env.local이 없어 fallback 문구로 동작합니다.");
}

createServer(async (req, res) => {
  const { pathname } = new URL(req.url, "http://localhost");

  if (pathname === "/api/judge" && req.method === "POST") {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const request = new Request("http://localhost/api/judge", {
      method: "POST",
      body: Buffer.concat(chunks),
    });
    const response = await POST(request);
    res.writeHead(response.status, { "Content-Type": "application/json; charset=utf-8" });
    res.end(await response.text());
    return;
  }

  const path = pathname === "/" ? "/index.html" : pathname;
  const type = TYPES[path.split(".").pop()];
  try {
    if (!type) throw new Error("지원하지 않는 파일");
    const file = await readFile(new URL(`.${path}`, import.meta.url));
    res.writeHead(200, { "Content-Type": `${type}; charset=utf-8` });
    res.end(file);
  } catch {
    res.writeHead(404).end("Not found");
  }
}).listen(PORT, "127.0.0.1", () => {
  console.log(`http://localhost:${PORT}`);
});
