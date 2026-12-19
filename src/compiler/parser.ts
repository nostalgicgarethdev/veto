import { tokenize, Token } from "./lexer";
import {
  AccountBinding,
  AccountDecl,
  ClauseNode,
  ExprNode,
  FieldDecl,
  InstructionDecl,
  ParamDecl,
  PrimitiveType,
  ProgramNode,
  StmtNode,
  SyntaxErrorItem,
} from "./types";

const PRIMITIVES = new Set<PrimitiveType>([
  "u8",
  "u16",
  "u32",
  "u64",
  "u128",
  "i64",
  "bool",
  "pubkey",
]);

export function exprToString(expr: ExprNode): string {
  switch (expr.kind) {
    case "number":
      return expr.raw;
    case "bool":
      return expr.value ? "true" : "false";
    case "string":
      return `"${expr.value}"`;
    case "ident":
      return expr.name;
    case "member":
      return `${exprToString(expr.object)}.${expr.property}`;
    case "old":
      return `old(${exprToString(expr.inner)})`;
    case "unary":
      return `${expr.op}${exprToString(expr.operand)}`;
    case "binary":
      return `${exprToString(expr.left)} ${expr.op} ${exprToString(expr.right)}`;
  }
}

export function parseVeto(source: string): {
  program: ProgramNode | null;
  errors: SyntaxErrorItem[];
} {
  const { tokens, errors: lexErrors } = tokenize(source);
  const errors: SyntaxErrorItem[] = [...lexErrors];
  let pos = 0;

  const peek = (offset = 0): Token =>
    tokens[Math.min(pos + offset, tokens.length - 1)];

  const next = (): Token => tokens[Math.min(pos++, tokens.length - 1)];

  const match = (value: string): boolean => {
    if (peek().value === value) {
      next();
      return true;
    }
    return false;
  };

  const expect = (value: string, context?: string): Token => {
    const t = peek();
    if (t.value === value) return next();
    errors.push({
      line: t.line,
      column: t.column,
      message: `Expected '${value}'${context ? ` ${context}` : ""}, got '${t.value || "EOF"}'`,
    });
    return t;
  };

  const expectIdent = (context?: string): Token => {
    const t = peek();
    if (t.kind === "ident" || (t.kind === "keyword" && !["program", "account", "instruction", "requires", "ensures", "invariant"].includes(t.value))) {
      return next();
    }
    errors.push({
      line: t.line,
      column: t.column,
      message: `Expected identifier${context ? ` ${context}` : ""}, got '${t.value || "EOF"}'`,
    });
    return next();
  };

  const expectType = (): PrimitiveType => {
    const t = peek();
    if (PRIMITIVES.has(t.value as PrimitiveType)) {
      next();
      return t.value as PrimitiveType;
    }
    errors.push({
      line: t.line,
      column: t.column,
      message: `Unknown type '${t.value}'. Expected u8, u16, u32, u64, u128, i64, bool, or pubkey.`,
    });
    next();
    return "u64";
  };

  // Expression parser with precedence
  const parseExpr = (): ExprNode => parseOr();

  const parseOr = (): ExprNode => {
    let left = parseAnd();
    while (peek().value === "||") {
      const opTok = next();
      const right = parseAnd();
      left = {
        kind: "binary",
        op: "||",
        left,
        right,
        span: { line: opTok.line, column: opTok.column },
      };
    }
    return left;
  };

  const parseAnd = (): ExprNode => {
    let left = parseEquality();
    while (peek().value === "&&") {
      const opTok = next();
      const right = parseEquality();
      left = {
        kind: "binary",
        op: "&&",
        left,
        right,
        span: { line: opTok.line, column: opTok.column },
      };
    }
    return left;
  };

  const parseEquality = (): ExprNode => {
    let left = parseComparison();
    while (peek().value === "==" || peek().value === "!=") {
      const opTok = next();
      const right = parseComparison();
      left = {
        kind: "binary",
        op: opTok.value as "==" | "!=",
        left,
        right,
        span: { line: opTok.line, column: opTok.column },
      };
    }
    return left;
  };

  const parseComparison = (): ExprNode => {
    let left = parseTerm();
    while (["<", "<=", ">", ">="].includes(peek().value)) {
      const opTok = next();
      const right = parseTerm();
      left = {
        kind: "binary",
        op: opTok.value as "<" | "<=" | ">" | ">=",
        left,
        right,
        span: { line: opTok.line, column: opTok.column },
      };
    }
    return left;
  };

  const parseTerm = (): ExprNode => {
    let left = parseFactor();
    while (peek().value === "+" || peek().value === "-") {
      const opTok = next();
      const right = parseFactor();
      left = {
        kind: "binary",
        op: opTok.value as "+" | "-",
        left,
        right,
        span: { line: opTok.line, column: opTok.column },
      };
    }
    return left;
  };

  const parseFactor = (): ExprNode => {
    let left = parseUnary();
    while (peek().value === "*" || peek().value === "/") {
      const opTok = next();
      const right = parseUnary();
      left = {
        kind: "binary",
        op: opTok.value as "*" | "/",
        left,
        right,
        span: { line: opTok.line, column: opTok.column },
      };
    }
    return left;
  };

  const parseUnary = (): ExprNode => {
    if (peek().value === "!" || peek().value === "-") {
      const opTok = next();
      const operand = parseUnary();
      return {
        kind: "unary",
        op: opTok.value as "!" | "-",
        operand,
        span: { line: opTok.line, column: opTok.column },
      };
    }
    return parsePostfix();
  };

  const parsePostfix = (): ExprNode => {
    let expr = parsePrimary();
    while (peek().value === ".") {
      next();
      const prop = expectIdent("after '.'");
      expr = {
        kind: "member",
        object: expr,
        property: prop.value,
        span: { line: prop.line, column: prop.column },
      };
    }
    return expr;
  };

  const parsePrimary = (): ExprNode => {
    const t = peek();
    if (t.kind === "number") {
      next();
      const cleaned = t.value.replace(/_/g, "");
      return {
        kind: "number",
        value: BigInt(cleaned || "0"),
        raw: t.value,
        span: { line: t.line, column: t.column },
      };
    }
    if (t.value === "true" || t.value === "false") {
      next();
      return {
        kind: "bool",
        value: t.value === "true",
        span: { line: t.line, column: t.column },
      };
    }
    if (t.kind === "string") {
      next();
      return {
        kind: "string",
        value: t.value,
        span: { line: t.line, column: t.column },
      };
    }
    if (t.value === "old") {
      const oldTok = next();
      expect("(", "after old");
      const inner = parseExpr();
      expect(")", "after old(...)");
      return {
        kind: "old",
        inner,
        span: { line: oldTok.line, column: oldTok.column },
      };
    }
    if (t.value === "(") {
      next();
      const inner = parseExpr();
      expect(")", "to close parenthesized expression");
      return inner;
    }
    if (t.kind === "ident" || t.kind === "keyword") {
      next();
      return {
        kind: "ident",
        name: t.value,
        span: { line: t.line, column: t.column },
      };
    }

    errors.push({
      line: t.line,
      column: t.column,
      message: `Expected expression, got '${t.value || "EOF"}'`,
    });
    next();
    return {
      kind: "number",
      value: 0n,
      raw: "0",
      span: { line: t.line, column: t.column },
    };
  };

  const parseStmtBlock = (): StmtNode[] => {
    const stmts: StmtNode[] = [];
    expect("{", "to open block");
    while (peek().kind !== "eof" && peek().value !== "}") {
      stmts.push(parseStmt());
      match(";");
    }
    expect("}", "to close block");
    return stmts;
  };

  const parseStmt = (): StmtNode => {
    const t = peek();
    if (t.value === "let") {
      next();
      const nameTok = expectIdent("after let");
      expect("=", "in let binding");
      const value = parseExpr();
      return {
        kind: "let",
        name: nameTok.value,
        value,
        span: { line: t.line, column: t.column },
      };
    }
    if (t.value === "if") {
      next();
      const condition = parseExpr();
      const thenBranch = parseStmtBlock();
      let elseBranch: StmtNode[] = [];
      if (match("else")) {
        elseBranch = parseStmtBlock();
      }
      return {
        kind: "if",
        condition,
        thenBranch,
        elseBranch,
        span: { line: t.line, column: t.column },
      };
    }
    if (t.value === "transfer") {
      next();
      expect("(", "after transfer");
      const fromTok = expectIdent("as transfer source");
      expect(",", "in transfer(from, to, amount)");
      const toTok = expectIdent("as transfer destination");
      expect(",", "in transfer(from, to, amount)");
      const amount = parseExpr();
      expect(")", "after transfer arguments");
      return {
        kind: "transfer",
        from: fromTok.value,
        to: toTok.value,
        amount,
        span: { line: t.line, column: t.column },
      };
    }
    if (t.value === "emit") {
      next();
      const evName = expectIdent("as event name");
      expect("(", "after event name");
      const args: { name: string; value: ExprNode }[] = [];
      while (peek().kind !== "eof" && peek().value !== ")") {
        const argName = expectIdent("as event field");
        expect(":", "after event field");
        const val = parseExpr();
        args.push({ name: argName.value, value: val });
        if (!match(",")) break;
      }
      expect(")", "after emit args");
      return {
        kind: "emit",
        eventName: evName.value,
        args,
        span: { line: t.line, column: t.column },
      };
    }

    // Assignment: target (= | += | -=) expr
    const target = parsePostfix();
    const opTok = peek();
    if (opTok.value === "=" || opTok.value === "+=" || opTok.value === "-=") {
      next();
      const value = parseExpr();
      return {
        kind: "assign",
        target,
        op: opTok.value as "=" | "+=" | "-=",
        value,
        span: { line: opTok.line, column: opTok.column },
      };
    }

    errors.push({
      line: opTok.line,
      column: opTok.column,
      message: `Expected statement or assignment operator (=, +=, -=), got '${opTok.value || "EOF"}'`,
    });
    next();
    return {
      kind: "assign",
      target,
      op: "=",
      value: { kind: "number", value: 0n, raw: "0", span: { line: opTok.line, column: opTok.column } },
      span: { line: opTok.line, column: opTok.column },
    };
  };

  const parseAccountDecl = (): AccountDecl => {
    const kw = expect("account");
    const nameTok = expectIdent("as account name");
    expect("{", "after account name");
    const fields: FieldDecl[] = [];
    while (peek().kind !== "eof" && peek().value !== "}") {
      const fName = expectIdent("as field name");
      expect(":", "after field name");
      const fType = expectType();
      fields.push({
        name: fName.value,
        type: fType,
        span: { line: fName.line, column: fName.column },
      });
      match(",");
      match(";");
    }
    expect("}", "to close account");
    return {
      name: nameTok.value,
      fields,
      span: { line: kw.line, column: kw.column },
    };
  };

  const parseInstructionDecl = (): InstructionDecl => {
    const kw = expect("instruction");
    const nameTok = expectIdent("as instruction name");
    expect("(", "after instruction name");

    const accounts: AccountBinding[] = [];
    const params: ParamDecl[] = [];

    while (peek().kind !== "eof" && peek().value !== ")") {
      const itemStart = peek();
      let isSigner = false;
      let isMut = false;
      let isInit = false;
      const pdaSeeds: string[] = [];
      const hasOne: string[] = [];

      // Parse account modifiers
      while (["signer", "mut", "init", "pda", "has_one"].includes(peek().value)) {
        const mod = next().value;
        if (mod === "signer") isSigner = true;
        else if (mod === "mut") isMut = true;
        else if (mod === "init") {
          isInit = true;
          isMut = true;
        } else if (mod === "pda") {
          expect("(", "after pda");
          while (peek().kind !== "eof" && peek().value !== ")") {
            const seedTok = next();
            pdaSeeds.push(seedTok.value);
            if (!match(",")) break;
          }
          expect(")", "after pda seeds");
        } else if (mod === "has_one") {
          expect("(", "after has_one");
          const hTok = expectIdent("inside has_one(...)");
          hasOne.push(hTok.value);
          expect(")", "after has_one(...)");
        }
      }

      const bName = expectIdent("as parameter/account name");
      expect(":", "after parameter/account name");
      const typeTok = peek();

      if (
        PRIMITIVES.has(typeTok.value as PrimitiveType) &&
        !isSigner &&
        !isMut &&
        !isInit &&
        pdaSeeds.length === 0 &&
        hasOne.length === 0
      ) {
        next();
        params.push({
          name: bName.value,
          type: typeTok.value as PrimitiveType,
          span: { line: itemStart.line, column: itemStart.column },
        });
      } else {
        const accType = next().value;
        accounts.push({
          name: bName.value,
          accountType: accType,
          isSigner,
          isMut,
          isInit,
          pdaSeeds,
          hasOne,
          span: { line: itemStart.line, column: itemStart.column },
        });
      }

      if (!match(",")) break;
    }

    expect(")", "after instruction parameters");

    const requires: ClauseNode[] = [];
    const ensures: ClauseNode[] = [];

    while (peek().value === "requires" || peek().value === "ensures") {
      const cTok = next();
      const expr = parseExpr();
      const clause: ClauseNode = {
        kind: cTok.value as "requires" | "ensures",
        expr,
        raw: exprToString(expr),
        span: { line: cTok.line, column: cTok.column },
      };
      if (clause.kind === "requires") requires.push(clause);
      else ensures.push(clause);
    }

    const body = parseStmtBlock();

    return {
      name: nameTok.value,
      accounts,
      params,
      requires,
      ensures,
      body,
      span: { line: kw.line, column: kw.column },
    };
  };

  // Top-level program
  if (peek().value !== "program") {
    const t = peek();
    errors.push({
      line: t.line,
      column: t.column,
      message: `Expected 'program <Name> { ... }' at top level, got '${t.value || "EOF"}'`,
    });
    return { program: null, errors };
  }

  const progKw = next();
  const progName = expectIdent("as program name");
  expect("{", "after program name");

  const accounts: AccountDecl[] = [];
  const invariants: ClauseNode[] = [];
  const instructions: InstructionDecl[] = [];

  while (peek().kind !== "eof" && peek().value !== "}") {
    const t = peek();
    if (t.value === "account") {
      accounts.push(parseAccountDecl());
    } else if (t.value === "invariant") {
      const invTok = next();
      const expr = parseExpr();
      invariants.push({
        kind: "invariant",
        expr,
        raw: exprToString(expr),
        span: { line: invTok.line, column: invTok.column },
      });
      match(";");
    } else if (t.value === "instruction") {
      instructions.push(parseInstructionDecl());
    } else {
      errors.push({
        line: t.line,
        column: t.column,
        message: `Unexpected token '${t.value}' in program body. Expected 'account', 'invariant', or 'instruction'.`,
      });
      next();
    }
  }

  expect("}", "to close program");

  return {
    program: {
      name: progName.value,
      accounts,
      invariants,
      instructions,
      span: { line: progKw.line, column: progKw.column },
    },
    errors,
  };
}
