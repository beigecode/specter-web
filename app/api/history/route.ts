import { NextResponse } from "next/server";
import { heliusProvider } from "@/lib/providers/helius";
import type { Timeframe } from "@/lib/providers/types";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mint = searchParams.get("mint") || undefined;
  const timeframe = (searchParams.get("timeframe") || "24h") as Timeframe;

  // Validate timeframe
  const validTimeframes: Timeframe[] = ["24h", "7d", "30d", "all"];
  if (!validTimeframes.includes(timeframe)) {
    return NextResponse.json(
      { error: "Invalid timeframe" },
      { status: 400 }
    );
  }

  try {
    const history = await heliusProvider.getHistory(mint, timeframe);

    return NextResponse.json(history, {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
      },
    });
  } catch (error) {
    console.error("History fetch error:", error);
    return NextResponse.json(
      { error: "Failed to fetch history" },
      { status: 500 }
    );
  }
}
