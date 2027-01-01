const named: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—",
  rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", hellip: "…", bull: "•", micro: "µ", mu: "μ",
  deg: "°", eacute: "é", frac12: "½", le: "≤", ge: "≥", times: "×", reg: "®", trade: "™",
};

/** Turns "&amp;" into "&". */
export const readEntities = (text: string) =>
  text.replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|(\w{1,8}));/gi, (whole, decimal, hex, name) => {
    if (name) return named[String(name).toLowerCase()] ?? whole;
    const code = decimal ? Number(decimal) : parseInt(hex, 16);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : " ";
  });

const notText = /<(script|style|head|noscript|svg|nav|header|footer|form|button|template)\b[\s\S]*?<\/\1\s*>/gi;
/** These stand inside a sentence. Every other tag starts a new line. */
const insideSentence = /<\/?(?:a|abbr|b|cite|em|font|i|mark|q|small|span|strong|sub|sup|u)\b[^>]*>/gi;

/** The text of a web page, one line for each paragraph, heading or list item. */
export function readLines(html: string) {
  const main = html.match(/<main\b[\s\S]*<\/main\s*>/i)?.[0] ?? html;
  const text = main
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(notText, "\n")
    // A line break in the code of a page means nothing.
    .replace(/\s+/g, " ")
    .replace(insideSentence, "")
    .replace(/<[^>]*>/g, "\n");
  return readEntities(text)
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

/** Long pages are cut, because every word costs money and time. */
const mostText = 14_000;

/** What follows is a list of studies or links, and no text about the ingredient. */
const isEnd = (line: string) =>
  /^(key references|references|for more information|more information|related (content|topics|links)|see also|about|glossary)$/i.test(line);

/** The lines as one text in which every sentence ends. */
export function joinLines(lines: string[]) {
  const end = lines.findIndex((line, place) => place > 5 && isEnd(line));
  return lines
    .slice(0, end < 0 ? undefined : end)
    .filter((line) => !/^skip to /i.test(line))
    .map((line) => (/[.!?:;,]$/.test(line) ? line : `${line}.`))
    .join(" ")
    .slice(0, mostText);
}
