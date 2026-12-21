import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(
    {
      error: {
        code: "NOT_IMPLEMENTED",
        message: "Scaffold placeholder",
        retryable: false,
        correlation_id: "scaffold",
      },
    },
    { status: 501 },
  );
}