// 2 A.M. Bank Text: One Liner
// One text message from the bank account itself, under 180 characters,
// sent right after an impulse purchase. Specifics do the work: the
// timestamp, the absurd item, the exact remaining balance.
import { writeFileSync, mkdirSync, chmodSync } from "node:fs";
import { dirname } from "node:path";

const MAX_CHARS = 179; // gate is 1-179: strictly under 180

const text =
  "2:04 AM. It's me, your balance. You just bought a $64 'emergency' " +
  "fondue set; I have $11.38 left and one question: who is the emergency for?";

// Generic bank-speak would kill the voice; none of it may appear.
const bannedStock = [
  "insufficient funds",
  "please contact",
  "dear customer",
  "transaction declined",
];

function validate(line: string): void {
  if (line.length === 0 || line.length > MAX_CHARS) {
    throw new Error(`text must be 1-${MAX_CHARS} chars, got ${line.length}`);
  }
  if (/[\r\n]/.test(line)) {
    throw new Error("bank text must be a single line");
  }
  // Shape, in order: 2 A.M. timestamp, the account speaking in first
  // person, the purchase, the balance, then the closing question.
  const beats = ["2:04 AM", "your balance", "fondue set", "$11.38", "emergency for?"];
  let cursor = -1;
  for (const beat of beats) {
    const at = line.indexOf(beat);
    if (at === -1 || at < cursor) {
      throw new Error(`beat missing or out of order: ${beat}`);
    }
    cursor = at;
  }
  const lower = line.toLowerCase();
  for (const stock of bannedStock) {
    if (lower.includes(stock)) {
      throw new Error(`generic bank-speak slipped in: ${stock}`);
    }
  }
}

// Arithmetic guard: the joke only works if the numbers are internally
// consistent — a balance smaller than the purchase, stated to the cent
// the way a real account would, and a price round enough to be impulse.
function checkNumbers(line: string): void {
  const amounts = [...line.matchAll(/\$(\d+\.\d{2}|\d+)/g)].map((m) =>
    Number(m[1]),
  );
  if (amounts.length !== 2) {
    throw new Error(`expected purchase and balance amounts, got ${amounts.length}`);
  }
  const [price, balance] = amounts;
  if (!(balance < price)) {
    throw new Error("remaining balance must be smaller than the purchase");
  }
  if (!/\$\d+\.\d{2}/.test(line)) {
    throw new Error("balance must be stated to the cent");
  }
}

validate(text);
checkNumbers(text);

const out = process.env.ENTRY_OUT || "/output/entry.txt";
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, text + "\n", { encoding: "utf8", mode: 0o644 });
chmodSync(out, 0o644); // umask can strip the write mode; pin it
console.log(`wrote ${text.length}/${MAX_CHARS} chars to ${out}`);
