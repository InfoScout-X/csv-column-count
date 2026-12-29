import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "fs";

// Count CSV fields per line with the brief's scanner, on raw bytes: only
// LF (10), double-quote (34) and comma (44) mean anything, and no byte of a
// multi-byte UTF-8 character can equal one of those, so BOM, NUL, emoji and
// other scripts pass through untouched. A double-quote toggles the quoted
// flag, except a doubled double-quote inside quotes is one literal quote
// and leaves the flag on. A comma outside quotes starts a new field, so a
// line's field count is its outside-quote commas plus one (empty line: 1).
function countFields(data) {
  const counts = [];
  let fields = 1;
  let quoted = false;
  for (let i = 0; i < data.length; i++) {
    const byte = data[i];
    if (byte === 10) {
      counts.push(fields);
      fields = 1;
      quoted = false;
    } else if (byte === 34) {
      if (quoted && data[i + 1] === 34) {
        i++; // doubled quote inside quotes: literal, flag stays on
      } else {
        quoted = !quoted;
      }
    } else if (byte === 44 && !quoted) {
      fields++;
    }
  }
  // The brief promises a trailing LF, so nothing is left over; if a file
  // ever lacked it, the last line still counts.
  if (data.length > 0 && data[data.length - 1] !== 10) {
    counts.push(fields);
  }
  return counts;
}

const inputDirectory = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDirectory = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const name = readdirSync(inputDirectory)[0];
const counts = countFields(readFileSync(inputDirectory + "/" + name));
mkdirSync(outputDirectory, { recursive: true });
writeFileSync(
  outputDirectory + "/" + name.replace(/\.in$/, ".out"),
  counts.length === 0 ? "" : counts.join("\n") + "\n",
);
