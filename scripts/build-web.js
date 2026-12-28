#!/usr/bin/env node
/* 从本仓库源码与数据重建单文件网页版（与 v3.1.1 发布包 app/index.html 逐字一致） */
'use strict';
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const rd = f => fs.readFileSync(path.join(root, f), 'utf8');
const data = JSON.parse(rd('data/questions.json'));
const manifest = JSON.parse(rd('laws/manifest.json'));
const lawsFull = manifest.files.map(f => JSON.parse(rd('laws/' + f)));
const p1 = rd('src/part1.html'), p2 = rd('src/part2.html');
const p3 = rd('src/part3a.js') + '\n' + rd('src/part3b.js');
const html = p1 + p2 + '\n<script>window.EXAM_DATA=' + JSON.stringify(data) + ';<\/script>\n'
  + '<script>window.EXAM_LAW_FULL=' + JSON.stringify(lawsFull) + ';<\/script>\n'
  + '<script>' + p3 + '<\/script>\n</body>\n</html>\n';
const out = path.join(root, 'dist', '法考全真机考模拟器.html');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html, 'utf8');
console.log('built', out, Buffer.byteLength(html), 'bytes; version', data.meta.version);
