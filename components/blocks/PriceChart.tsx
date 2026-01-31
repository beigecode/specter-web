"use client";

import dynamic from "next/dynamic";
import type { PricePoint } from "@/lib/providers/types";

interface PriceChartProps {
  data: PricePoint[];
  isLoading?: boolean;
}

// Dynamically import the entire chart component to avoid SSR issues
const ChartInner = dynamic(() => import("./PriceChartInner"), {
  ssr: false,
  loading: () => (
    <div className="h-[200px] flex items-center justify-center">
      <div className="skeleton w-full h-full rounded-lg" />
    </div>
  ),
});

export function PriceChart({ data, isLoading }: PriceChartProps) {
  if (isLoading) {
    return (
      <div className="h-[200px] flex items-center justify-center">
        <div className="skeleton w-full h-full rounded-lg" />
      </div>
    );
  }

  if (!data.length) {
    return (
      <div className="h-[200px] flex items-center justify-center text-muted text-sm">
        No data available
      </div>
    );
  }

  return <ChartInner data={data} />;
}
