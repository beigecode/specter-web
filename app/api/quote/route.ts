import { NextResponse } from "next/server";
import { heliusProvider } from "@/lib/providers/helius";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mint = searchParams.get("mint") || undefined;

  try {
    const quote = await heliusProvider.getQuote(mint);

    return NextResponse.json(quote, {
      headers: {
        "Cache-Control": "public, s-maxage=5, stale-while-revalidate=10",
      },
    });
  } catch (error) {
    console.error("Quote fetch error:", error);
    return NextResponse.json(
      { error: "Failed to fetch quote" },
      { status: 500 }
    );
  }
}
