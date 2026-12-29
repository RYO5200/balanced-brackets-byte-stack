import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const names = readdirSync(inputDir).filter((name) => name.endsWith(".in"));
names.sort();
const inputName = names[0];
const data = readFileSync(join(inputDir, inputName));

// Answers are at most six bytes per line ("false\n"); one line needs at
// least its LF in the input, so this buffer is always large enough.
const answer = Buffer.allocUnsafe((data.length + 1) * 6);
let answerLength = 0;

// The stack holds the closing byte each open bracket is waiting for.
// Depth is bounded by the brief, but grow anyway rather than trusting it.
let waiting = new Uint8Array(16384);
let depth = 0;
let lineOk = true;

function finishLine() {
  if (lineOk && depth === 0) {
    answer[answerLength++] = 116; // t
    answer[answerLength++] = 114; // r
    answer[answerLength++] = 117; // u
    answer[answerLength++] = 101; // e
  } else {
    answer[answerLength++] = 102; // f
    answer[answerLength++] = 97; // a
    answer[answerLength++] = 108; // l
    answer[answerLength++] = 115; // s
    answer[answerLength++] = 101; // e
  }
  answer[answerLength++] = 10; // LF
  depth = 0;
  lineOk = true;
}

for (let i = 0; i < data.length; i++) {
  const byte = data[i];
  if (byte === 10) {
    finishLine();
  } else if (!lineOk) {
    // This line is already unbalanced; only its LF still matters.
    continue;
  } else if (byte === 40 || byte === 91 || byte === 123) {
    if (depth === waiting.length) {
      const bigger = new Uint8Array(waiting.length * 2);
      bigger.set(waiting);
      waiting = bigger;
    }
    // "(" waits for ")", "[" for "]", "{" for "}".
    waiting[depth++] = byte === 40 ? 41 : byte + 2;
  } else if (byte === 41 || byte === 93 || byte === 125) {
    if (depth === 0 || waiting[depth - 1] !== byte) {
      lineOk = false;
      // Nothing later on this line can change the answer, so jump
      // straight to its LF instead of scanning the rest byte by byte.
      const nextLf = data.indexOf(10, i);
      i = nextLf === -1 ? data.length : nextLf - 1;
    } else {
      depth--;
    }
  }
  // Every other byte is ignored, whatever it looks like in UTF-8.
}

// The brief ends the file with an LF; if one is ever missing, the last
// partial line still deserves its answer rather than being dropped.
if (data.length > 0 && data[data.length - 1] !== 10) {
  finishLine();
}

mkdirSync(outputDir, { recursive: true });
const outputName = inputName.slice(0, -3) + ".out";
writeFileSync(join(outputDir, outputName), answer.subarray(0, answerLength));
