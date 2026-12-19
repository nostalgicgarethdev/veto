import { NextResponse } from "next/server";
import { compileVeto } from "@/compiler";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const source = typeof body?.source === "string" ? body.source : "";
    if (!source.trim()) {
      return NextResponse.json(
        { ok: false, error: "Missing 'source' string in request body." },
        { status: 400 }
      );
    }
    if (source.length > 100_000) {
      return NextResponse.json(
        { ok: false, error: "Source exceeds 100KB limit." },
        { status: 413 }
      );
    }
    const result = compileVeto(source);
    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON request body." },
      { status: 400 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    compiler: "veto-0.5.0",
    tagline: "Most compilers trust you. Veto doesn't.",
    usage: 'POST /api/compile with { "source": "program ... { ... }" }',
  });
}
