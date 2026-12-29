// A small server for looking at the page on this computer: npm start, then open the address it prints.
import http from 'http';
import fs from 'fs';
const port = process.env.PORT || 4173;
http.createServer((q, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(fs.readFileSync('index.html')); }).listen(port, () => console.log(`http://localhost:${port}`));
