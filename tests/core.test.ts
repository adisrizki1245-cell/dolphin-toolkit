import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  calcDiscount,
  calcPercentChange,
  calcPercentOf,
  evaluateExpression,
} from "../src/lib/calc";
import { convertUnit, getTextStats, transformText } from "../src/lib/converters";
import {
  evaluatePasswordStrength,
  generatePassphrase,
  generatePassword,
} from "../src/lib/password";
import {
  mergePdfs,
  parsePageRanges,
  rotatePdf,
  splitPdf,
  textToPdf,
  getPdfPageCount,
} from "../src/lib/pdf";
import { registerSchema, syncPayloadSchema } from "../src/lib/validators";

describe("calc engine", () => {
  it("handles operator precedence, parentheses, unary negation, and decimals", () => {
    assert.equal(evaluateExpression("2 + 3 * 4"), 14);
    assert.equal(evaluateExpression("(2 + 3) * 4"), 20);
    assert.equal(evaluateExpression("-3 + 5"), 2);
    assert.equal(evaluateExpression("0.1 + 0.2"), 0.3);
    assert.equal(evaluateExpression("2 ^ 3 ^ 2"), 512);
    assert.equal(evaluateExpression("5!"), 120);
  });

  it("handles scientific functions in DEG and RAD modes", () => {
    assert.equal(evaluateExpression("sin(30)", "DEG"), 0.5);
    assert.equal(evaluateExpression("cos(0)", "DEG"), 1);
    assert.equal(evaluateExpression("sqrt(81) + log(100)"), 11);
    assert.ok(Math.abs(evaluateExpression("sin(pi/2)", "RAD") - 1) < 1e-10);
  });

  it("rejects division by zero and invalid input", () => {
    assert.throws(() => evaluateExpression("10 / 0"));
    assert.throws(() => evaluateExpression("sqrt(-4)"));
    assert.throws(() => evaluateExpression("2 + (3 * 4"));
    assert.throws(() => evaluateExpression("alert(1)"));
  });

  it("calculates discounts and percentages accurately", () => {
    const d = calcDiscount(200000, 25, 10);
    assert.equal(d.saved, 50000);
    assert.equal(d.afterDiscount, 150000);
    assert.equal(d.tax, 15000);
    assert.equal(d.finalPrice, 165000);
    assert.equal(calcPercentOf(15, 400), 60);
    assert.equal(calcPercentChange(200, 250), 25);
  });
});

describe("converters engine", () => {
  it("converts length, weight, data, and temperature units accurately", () => {
    assert.equal(convertUnit(1, "length", "km", "m"), 1000);
    assert.equal(convertUnit(1, "weight", "kg", "g"), 1000);
    assert.equal(convertUnit(1, "data", "KiB", "B"), 1024);
    assert.ok(Math.abs(convertUnit(100, "temperature", "C", "F") - 212) < 1e-9);
    assert.ok(Math.abs(convertUnit(0, "temperature", "C", "K") - 273.15) < 1e-9);
  });

  it("transforms text cases, Base64, URL encoding, and JSON", () => {
    assert.equal(transformText("halo dunia keren", "camel"), "haloDuniaKeren");
    assert.equal(transformText("haloDuniaKeren", "snake"), "halo_dunia_keren");
    assert.equal(transformText("Halo Dunia", "kebab"), "halo-dunia");

    const encoded = transformText("Halo 🌍 Dolphin", "base64-encode");
    assert.equal(transformText(encoded, "base64-decode"), "Halo 🌍 Dolphin");

    const urlEnc = transformText("a=1&b=halo dunia", "url-encode");
    assert.equal(transformText(urlEnc, "url-decode"), "a=1&b=halo dunia");

    assert.equal(transformText('{"a":1}', "json-pretty"), '{\n  "a": 1\n}');
    assert.throws(() => transformText("{bad json", "json-pretty"));

    const stats = getTextStats("Satu dua\nTiga empat lima");
    assert.equal(stats.words, 5);
    assert.equal(stats.lines, 2);
  });
});

describe("password engine", () => {
  it("generates passwords honoring length and character pools", () => {
    const pw = generatePassword({
      length: 20,
      uppercase: true,
      lowercase: true,
      numbers: true,
      symbols: true,
      excludeSimilar: true,
    });
    assert.equal(pw.length, 20);
    assert.match(pw, /[A-Z]/);
    assert.match(pw, /[a-z]/);
    assert.match(pw, /[0-9]/);
    assert.match(pw, /[^a-zA-Z0-9]/);
    assert.doesNotMatch(pw, /[0Oo1lI|]/);

    const strength = evaluatePasswordStrength(pw);
    assert.ok(strength.score >= 3);
    assert.ok(strength.entropyBits > 90);
  });

  it("flags weak passwords and creates valid passphrases", () => {
    const weak = evaluatePasswordStrength("password1234");
    assert.ok(weak.warnings.length > 0);
    assert.ok(weak.score <= 2);

    const phrase = generatePassphrase({
      words: 4,
      separator: "-",
      capitalize: true,
      includeNumber: true,
    });
    assert.equal(phrase.split("-").length, 4);
    assert.match(phrase, /\d{2}/);
  });
});

describe("pdf engine", () => {
  it("parses page ranges cleanly and rejects invalid specs", () => {
    assert.deepEqual(parsePageRanges("1-3, 5, 2", 6), [1, 2, 3, 5]);
    assert.deepEqual(parsePageRanges("4-2", 6), [4, 3, 2]);
    assert.throws(() => parsePageRanges("0-2", 5));
    assert.throws(() => parsePageRanges("1-9", 5));
    assert.throws(() => parsePageRanges("abc", 5));
    assert.throws(() => parsePageRanges("", 5));
  });

  it("creates, merges, splits, and rotates real PDF documents", async () => {
    const pdf1 = await textToPdf("# Judul Satu\nHalo dari Dolphin Toolkit.\n- Poin A\n- Poin B", {
      title: "Catatan Uji 1",
      pageSize: "a4",
      marginPt: 48,
      fontSize: 12,
    });
    const pdf2 = await textToPdf("Halaman dokumen kedua.", {
      title: "Catatan Uji 2",
      pageSize: "a4",
      marginPt: 48,
      fontSize: 12,
    });

    assert.equal(await getPdfPageCount(pdf1), 1);
    assert.equal(await getPdfPageCount(pdf2), 1);

    const merged = await mergePdfs([pdf1, pdf2]);
    assert.equal(await getPdfPageCount(merged), 2);

    const split = await splitPdf(merged, "2");
    assert.equal(await getPdfPageCount(split), 1);

    const rotated = await rotatePdf(merged, 90, "1");
    assert.equal(await getPdfPageCount(rotated), 2);
  });
});

describe("validators", () => {
  it("validates register and sync payloads", () => {
    const ok = registerSchema.safeParse({
      email: " USER@Example.COM ",
      password: "PasswordKuat99!",
      name: "Budi",
    });
    assert.ok(ok.success);
    if (ok.success) assert.equal(ok.data.email, "user@example.com");

    const bad = registerSchema.safeParse({ email: "bukan-email", password: "123" });
    assert.ok(!bad.success);

    const syncOk = syncPayloadSchema.safeParse({
      notes: [
        {
          clientId: "n-1",
          title: "Halo",
          content: "Isi",
          tags: ["kerja"],
          pinned: true,
        },
      ],
    });
    assert.ok(syncOk.success);
  });
});
