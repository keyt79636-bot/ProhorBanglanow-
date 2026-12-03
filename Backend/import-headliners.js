"use strict";

const fs = require("node:fs");
const path = require("node:path");

const srcFile = process.argv[2] || "G:\\Prohor\\NEws 2122026.txt";
const raw = fs.readFileSync(srcFile, "utf8").replace(/\r\n/g, "\n");
const blocks = raw.split(/(?=^শিরোনাম:)/m).map((b) => b.trim()).filter(Boolean);

function mapCat(desk, title) {
  const s = `${desk} ${title}`;
  if (/কলকাতা/.test(s) && !/টলিউড/.test(s)) return "kol";
  if (/টলিউড|বক্স অফিস|ওটিটি|বিনোদন/.test(s)) return "binodon";
  if (/সোনা|জিডিপি|অর্থনীতি|শুল্ক|বাণিজ্য|রিজার্ভ/.test(s)) return "byabsha";
  if (/উত্তর কোরিয়া|বেজিং|চিন|আন্তর্জাতিক/.test(s)) return "bishwa";
  if (/রাজ্য|পশ্চিমবঙ্গ|যাদবপুর|শুভেন্দু/.test(s)) return "rajya";
  if (/স্বাস্থ্য|ওভারি/.test(s)) return "sahitya";
  return "desh";
}

function mapKind(desk) {
  if (/বিশ্লেষণ/.test(desk)) return "analysis";
  if (/বিশেষ প্রতিবেদন/.test(desk)) return "article";
  return "news";
}

const seen = new Set();
const headliners = [];
const nowMs = Date.now();

blocks.forEach((b, idx) => {
  const lines = b.split("\n").map((l) => l.trim()).filter(Boolean);
  const title = (lines[0] || "").replace(/^শিরোনাম:\s*/, "").trim();
  const dek = (lines[1] || "").replace(/^উপ-শিরোনাম:\s*/, "").trim();
  const desk = (lines[2] || "প্রহর নিউজ ডেস্ক:").replace(/:\s*$/, "").trim();
  const body = lines.slice(3).join("\n\n").trim();
  if (!title || seen.has(title)) return;
  seen.add(title);

  const cat = mapCat(desk, title);
  const kind = mapKind(desk);
  const deskParts = desk.split("|").map((x) => x.trim());

  headliners.push({
    id: `hl_${headliners.length + 1}`,
    order: headliners.length + 1,
    cat,
    kind,
    title,
    dek,
    body,
    by: deskParts[0] || "প্রহর নিউজ ডেস্ক",
    source: "প্রহর বিশেষ সংস্করণ",
    tag: deskParts[1] || "হেডলাইনার",
    url: "",
    ts: nowMs - headliners.length * 300000,
    isHeadliner: true,
    hot: true
  });
});

const frontendDir = fs.existsSync(path.join(__dirname, "..", "public"))
  ? path.join(__dirname, "..", "public")
  : path.join(__dirname, "..", "..", "frontend");
const dataDir = path.join(frontendDir, "data");
fs.mkdirSync(dataDir, { recursive: true });
const json = JSON.stringify(headliners, null, 2);
fs.writeFileSync(path.join(dataDir, "headliners.json"), json, "utf8");
fs.writeFileSync(path.join(dataDir, "headliners.js"), `window.__PROHOR_HEADLINERS__ = ${json};\n`, "utf8");

console.log(`Imported ${headliners.length} unique ordered headliners from ${srcFile}`);
headliners.forEach((h) => console.log(`  ${h.order}. [${h.cat}/${h.tag}] ${h.title.slice(0, 62)}...`));
