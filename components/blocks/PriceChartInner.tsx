"use client";

import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatPrice } from "@/lib/format";
import type { PricePoint } from "@/lib/providers/types";

interface PriceChartInnerProps {
  data: PricePoint[];
}

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ value: number; payload: PricePoint }>;
}) {
  if (!active || !payload?.length) return null;

  const point = payload[0];
  const date = new Date(point.payload.t);

  return (
    <div className="bg-ink text-paper px-3 py-2 rounded-md text-xs font-mono shadow-lg">
      <div className="font-semibold">{formatPrice(point.value)}</div>
      <div className="text-paper/70">
        {date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })}
      </div>
    </div>
  );
}

export default function PriceChartInner({ data }: PriceChartInnerProps) {
  // Calculate min/max for better visualization
  const prices = data.map((d) => d.p);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const padding = (maxPrice - minPrice) * 0.1;

  return (
    <div className="h-[200px] -mx-2">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 10, right: 10, left: 10, bottom: 0 }}
        >
          <defs>
            <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity={0.2} />
              <stop offset="100%" stopColor="currentColor" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="t"
            tickLine={false}
            axisLine={false}
            tick={false}
            hide
          />
          <YAxis
            domain={[minPrice - padding, maxPrice + padding]}
            tickLine={false}
            axisLine={false}
            tick={false}
            hide
          />
          <Tooltip
            content={<CustomTooltip />}
            cursor={{
              stroke: "var(--muted)",
              strokeWidth: 1,
              strokeDasharray: "4 4",
            }}
          />
          <Area
            type="monotone"
            dataKey="p"
            stroke="currentColor"
            strokeWidth={1.5}
            fill="url(#priceGradient)"
            className="text-ink"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}


