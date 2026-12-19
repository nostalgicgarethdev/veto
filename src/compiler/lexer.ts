export type TokenKind =
  | "keyword"
  | "ident"
  | "number"
  | "string"
  | "op"
  | "punct"
  | "eof";

export interface Token {
  kind: TokenKind;
  value: string;
  line: number;
  column: number;
}

const KEYWORDS = new Set([
  "program",
  "account",
  "instruction",
  "requires",
  "ensures",
  "invariant",
  "let",
  "if",
  "else",
  "transfer",
  "emit",
  "old",
  "true",
  "false",
  "signer",
  "mut",
  "init",
  "pda",
  "has_one",
  "u8",
  "u16",
  "u32",
  "u64",
  "u128",
  "i64",
  "bool",
  "pubkey",
  "to",
  "from",
]);

const TWO_CHAR_OPS = new Set(["==", "!=", "<=", ">=", "&&", "||", "+=", "-="]);
const SINGLE_OPS = new Set(["+", "-", "*", "/", "=", "<", ">", "!"]);
const PUNCT = new Set(["{", "}", "(", ")", "[", "]", ":", ",", ".", ";"]);

export function tokenize(source: string): {
  tokens: Token[];
  errors: { line: number; column: number; message: string }[];
} {
  const tokens: Token[] = [];
  const errors: { line: number; column: number; message: string }[] = [];

  let i = 0;
  let line = 1;
  let col = 1;

  const advance = () => {
    const ch = source[i++];
    if (ch === "\n") {
      line++;
      col = 1;
    } else {
      col++;
    }
    return ch;
  };

  while (i < source.length) {
    const ch = source[i];

    // Whitespace
    if (ch === " " || ch === "\t" || ch === "\r" || ch === "\n") {
      advance();
      continue;
    }

    // Comments: // or #
    if ((ch === "/" && source[i + 1] === "/") || ch === "#") {
      while (i < source.length && source[i] !== "\n") advance();
      continue;
    }

    const startLine = line;
    const startCol = col;

    // String literal
    if (ch === '"' || ch === "'") {
      const quote = advance();
      let str = "";
      while (i < source.length && source[i] !== quote && source[i] !== "\n") {
        str += advance();
      }
      if (source[i] === quote) {
        advance();
        tokens.push({ kind: "string", value: str, line: startLine, column: startCol });
      } else {
        errors.push({
          line: startLine,
          column: startCol,
          message: "Unterminated string literal",
        });
      }
      continue;
    }

    // Number literal
    if (/[0-9]/.test(ch)) {
      let num = "";
      while (i < source.length && /[0-9_]/.test(source[i])) {
        num += advance();
      }
      tokens.push({ kind: "number", value: num, line: startLine, column: startCol });
      continue;
    }

    // Identifier / Keyword
    if (/[a-zA-Z_]/.test(ch)) {
      let ident = "";
      while (i < source.length && /[a-zA-Z0-9_]/.test(source[i])) {
        ident += advance();
      }
      tokens.push({
        kind: KEYWORDS.has(ident) ? "keyword" : "ident",
        value: ident,
        line: startLine,
        column: startCol,
      });
      continue;
    }

    // Two-char operator
    const two = source.slice(i, i + 2);
    if (TWO_CHAR_OPS.has(two)) {
      advance();
      advance();
      tokens.push({ kind: "op", value: two, line: startLine, column: startCol });
      continue;
    }

    // Single-char operator
    if (SINGLE_OPS.has(ch)) {
      advance();
      tokens.push({ kind: "op", value: ch, line: startLine, column: startCol });
      continue;
    }

    // Punctuation
    if (PUNCT.has(ch)) {
      advance();
      tokens.push({ kind: "punct", value: ch, line: startLine, column: startCol });
      continue;
    }

    errors.push({
      line: startLine,
      column: startCol,
      message: `Unexpected character '${ch}'`,
    });
    advance();
  }

  tokens.push({ kind: "eof", value: "", line, column: col });
  return { tokens, errors };
}
