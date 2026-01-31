import { NextResponse } from "next/server";
import { heliusProvider } from "@/lib/providers/helius";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mint = searchParams.get("mint") || undefined;

  try {
    const [holders, meta] = await Promise.all([
      heliusProvider.getTopHolders(mint),
      heliusProvider.getTokenMeta(mint),
    ]);

    return NextResponse.json(
      { holders, meta },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  } catch (error) {
    console.error("Holders fetch error:", error);
    return NextResponse.json(
      { error: "Failed to fetch holders" },
      { status: 500 }
    );
  }
}
