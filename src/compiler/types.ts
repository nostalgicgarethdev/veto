export type PrimitiveType =
  | "u8"
  | "u16"
  | "u32"
  | "u64"
  | "u128"
  | "i64"
  | "bool"
  | "pubkey";

export interface SourceSpan {
  line: number;
  column: number;
}

export interface FieldDecl {
  name: string;
  type: PrimitiveType;
  span: SourceSpan;
}

export interface AccountDecl {
  name: string;
  fields: FieldDecl[];
  span: SourceSpan;
}

export interface ParamDecl {
  name: string;
  type: PrimitiveType;
  span: SourceSpan;
}

export interface AccountBinding {
  name: string;
  accountType: string;
  isSigner: boolean;
  isMut: boolean;
  isInit: boolean;
  pdaSeeds: string[];
  hasOne: string[];
  span: SourceSpan;
}

export type ExprNode =
  | { kind: "number"; value: bigint; raw: string; span: SourceSpan }
  | { kind: "bool"; value: boolean; span: SourceSpan }
  | { kind: "string"; value: string; span: SourceSpan }
  | { kind: "ident"; name: string; span: SourceSpan }
  | { kind: "member"; object: ExprNode; property: string; span: SourceSpan }
  | { kind: "old"; inner: ExprNode; span: SourceSpan }
  | { kind: "unary"; op: "!" | "-"; operand: ExprNode; span: SourceSpan }
  | {
      kind: "binary";
      op:
        | "+"
        | "-"
        | "*"
        | "/"
        | "=="
        | "!="
        | "<"
        | "<="
        | ">"
        | ">="
        | "&&"
        | "||";
      left: ExprNode;
      right: ExprNode;
      span: SourceSpan;
    };

export type StmtNode =
  | { kind: "let"; name: string; value: ExprNode; span: SourceSpan }
  | {
      kind: "assign";
      target: ExprNode;
      op: "=" | "+=" | "-=";
      value: ExprNode;
      span: SourceSpan;
    }
  | {
      kind: "if";
      condition: ExprNode;
      thenBranch: StmtNode[];
      elseBranch: StmtNode[];
      span: SourceSpan;
    }
  | {
      kind: "transfer";
      from: string;
      to: string;
      amount: ExprNode;
      span: SourceSpan;
    }
  | {
      kind: "emit";
      eventName: string;
      args: { name: string; value: ExprNode }[];
      span: SourceSpan;
    };

export interface ClauseNode {
  kind: "requires" | "ensures" | "invariant";
  expr: ExprNode;
  raw: string;
  span: SourceSpan;
}

export interface InstructionDecl {
  name: string;
  accounts: AccountBinding[];
  params: ParamDecl[];
  requires: ClauseNode[];
  ensures: ClauseNode[];
  body: StmtNode[];
  span: SourceSpan;
}

export interface ProgramNode {
  name: string;
  accounts: AccountDecl[];
  invariants: ClauseNode[];
  instructions: InstructionDecl[];
  span: SourceSpan;
}

export interface SyntaxErrorItem {
  line: number;
  column: number;
  message: string;
}

export type ObligationCategory =
  | "signer_check"
  | "owner_check"
  | "pda_seed_check"
  | "no_reinit"
  | "checked_underflow"
  | "checked_overflow"
  | "non_zero_divisor"
  | "invariant_preservation"
  | "ensures_postcondition"
  | "rent_solvency";

export interface Counterexample {
  summary: string;
  assignments: Record<string, string>;
  violatedRule: string;
  fixHint: string;
}

export interface ProofObligation {
  id: string;
  instruction: string;
  category: ObligationCategory;
  title: string;
  expression: string;
  line: number;
  status: "proven" | "vetoed";
  solverMs: number;
  explanation: string;
  counterexample?: Counterexample;
}

export interface CuEstimate {
  instruction: string;
  computeUnits: number;
  accountCount: number;
  pdaDerivations: number;
  cpiTransfers: number;
}

export interface AnchorIdl {
  address: string;
  metadata: {
    name: string;
    version: string;
    spec: string;
    description: string;
  };
  instructions: {
    name: string;
    accounts: { name: string; writable?: boolean; signer?: boolean }[];
    args: { name: string; type: string }[];
  }[];
  accounts: {
    name: string;
    sizeBytes: number;
    fields: { name: string; type: string }[];
  }[];
  errors: { code: number; name: string; msg: string }[];
}

export interface ProofCertificate {
  version: string;
  compiler: string;
  program: string;
  verdict: "VERIFIED" | "VETOED";
  sourceSha256: string;
  astSha256: string;
  rustSha256: string | null;
  certificateSha256: string;
  obligationsTotal: number;
  obligationsProven: number;
  obligationsVetoed: number;
  checks: {
    id: string;
    instruction: string;
    category: ObligationCategory;
    status: "proven" | "vetoed";
    expression: string;
  }[];
}

export interface CompileResult {
  ok: boolean;
  verified: boolean;
  bytecodeAllowed: boolean;
  programName: string | null;
  syntaxErrors: SyntaxErrorItem[];
  obligations: ProofObligation[];
  rustCode: string | null;
  idl: AnchorIdl | null;
  cuEstimates: CuEstimate[];
  certificate: ProofCertificate | null;
  compileTimeMs: number;
  stats: {
    accounts: number;
    instructions: number;
    invariants: number;
    provenCount: number;
    vetoedCount: number;
  };
}
