import fs from "node:fs";

// מנטרל תווים שיכולים להפוך טקסט מהכרטיס לקוד HTML/JS (הגנה מפני XSS)
const esc = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const dir = "students";
let cards = "";
if (fs.existsSync(dir)) {
  for (const file of fs.readdirSync(dir)) {
    const d = JSON.parse(fs.readFileSync(dir + "/" + file, "utf8"));
    const fact = d.fun_fact ? " — " + esc(d.fun_fact) : "";
    cards += "<li><b>" + esc(d.name) + "</b> - " + esc(d.profession) + fact + "</li>";
  }
}
fs.mkdirSync("_site", { recursive: true });
const html = '<!DOCTYPE html><html dir="rtl" lang="he"><body><h1>דף הכיתה שלי</h1><ul>' + cards + "</ul></body></html>";
fs.writeFileSync("_site/index.html", html);
