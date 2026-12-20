// scripts/check-cards.mjs
// בודק שכל כרטיס (קובץ JSON) בתיקיית students/ תקין.
// שימוש: node scripts/check-cards.mjs [נתיב-לתיקייה]
// אם יש שגיאה: מדפיס אותה בעברית ויוצא עם exit code 1.

import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const studentsDir = process.argv[2]
  ? resolve(process.argv[2])
  : resolve(scriptDir, "..", "students");

// ---- חוקים ----
const FILENAME_RE = /^[a-z0-9-]+\.json$/;
const LIMITS = { name: 20, profession: 40, fun_fact: 60 };

// תבניות לתוכן אסור (מייל / טלפון / קישור)
const EMAIL_RE = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const LINK_RE =
  /(https?:\/\/|www\.)\S+|\b[\w-]+\.(com|org|net|io|co|il|dev|app|me|ly|info|biz)\b/i;
const PHONE_CANDIDATE_RE = /\+?\d[\d\s\-().]{5,}\d/g;

const errors = [];
const fail = (file, message) => errors.push(`${file} — ${message}`);

// ספירת תווים אמיתית (גם לעברית ולאימוג'י)
const length = (text) => [...text].length;

function hasPhone(text) {
  const matches = text.match(PHONE_CANDIDATE_RE) ?? [];
  return matches.some((m) => m.replace(/\D/g, "").length >= 7);
}

function checkForbidden(file, field, text) {
  // בכוונה לא מדפיסים את הערך עצמו, כדי לא לחשוף מידע אישי בלוג
  if (EMAIL_RE.test(text)) fail(file, `בשדה "${field}" יש כתובת מייל, וזה אסור`);
  if (hasPhone(text)) fail(file, `בשדה "${field}" יש מספר טלפון, וזה אסור`);
  if (LINK_RE.test(text)) fail(file, `בשדה "${field}" יש קישור, וזה אסור`);
}

function checkCard(file, data) {
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    fail(file, "התוכן חייב להיות אובייקט JSON (בין { } )");
    return;
  }

  // שדות חובה: name, profession. אופציונלי: fun_fact
  for (const field of ["name", "profession", "fun_fact"]) {
    const required = field !== "fun_fact";
    const value = data[field];

    if (value === undefined) {
      if (required) fail(file, `חסר שדה חובה "${field}"`);
      continue;
    }
    if (typeof value !== "string") {
      fail(file, `השדה "${field}" חייב להיות טקסט`);
      continue;
    }
    if (required && value.trim() === "") {
      fail(file, `השדה "${field}" ריק`);
      continue;
    }
    if (length(value) > LIMITS[field]) {
      fail(
        file,
        `השדה "${field}" ארוך מדי (${length(value)} תווים, מותר עד ${LIMITS[field]})`
      );
    }
  }

  // בדיקת תוכן אסור בכל שדה טקסט, גם בשדות שלא הוגדרו
  for (const [field, value] of Object.entries(data)) {
    if (typeof value === "string") checkForbidden(file, field, value);
  }
}

// ---- ריצה ----
if (!existsSync(studentsDir) || !statSync(studentsDir).isDirectory()) {
  console.error(`שגיאה: התיקייה students/ לא נמצאה (${studentsDir})`);
  process.exit(1);
}

const files = readdirSync(studentsDir, { withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => entry.name)
  .sort();

for (const file of files) {
  if (!FILENAME_RE.test(file)) {
    fail(
      file,
      "שם הקובץ לא תקין: מותר רק אותיות קטנות באנגלית, מספרים ומקף, והסיומת .json"
    );
    continue;
  }

  let data;
  try {
    const raw = readFileSync(join(studentsDir, file), "utf8").replace(/^\uFEFF/, "");
    data = JSON.parse(raw);
  } catch {
    fail(file, "הקובץ אינו JSON תקין");
    continue;
  }

  checkCard(file, data);
}

if (errors.length > 0) {
  console.error(`נמצאו ${errors.length} שגיאות:\n`);
  for (const error of errors) console.error(`❌ ${error}`);
  process.exit(1);
}

console.log(`✅ כל ${files.length} הכרטיסים תקינים`);
