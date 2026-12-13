"use client";

import React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface ChartDataPoint {
  label: string;
  revenue: number;
  orders: number;
}

export interface DistributionSlice {
  name: string;
  value: number;
}

const PIE_COLORS = ["#350B0D", "#C69A50", "#7B2427", "#E6C58B", "#210607", "#9C7332", "#5A171A"];

export function DashboardCharts({
  data,
  statusDistribution,
}: {
  data: ChartDataPoint[];
  statusDistribution?: DistributionSlice[];
}) {
  if (!data.length && !(statusDistribution && statusDistribution.length)) {
    return (
      <div className="rounded-2xl border border-[#C69A50]/35 bg-white p-8 text-center text-sm text-[#6B5650]">
        Sales charts and order status distributions will populate automatically once orders are placed in Supabase.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="rounded-2xl border border-[#C69A50]/35 bg-white p-5 luxury-shadow">
        <h3 className="font-heritage text-xl font-bold text-[#350B0D]">Revenue Trend (INR)</h3>
        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E6D9C7" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#2B1916" }} />
              <YAxis tick={{ fontSize: 11, fill: "#2B1916" }} />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#350B0D"
                fill="#C69A50"
                fillOpacity={0.35}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-2xl border border-[#C69A50]/35 bg-white p-5 luxury-shadow">
        <h3 className="font-heritage text-xl font-bold text-[#350B0D]">Order Volume</h3>
        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E6D9C7" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#2B1916" }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#2B1916" }} />
              <Tooltip />
              <Bar dataKey="orders" fill="#350B0D" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {statusDistribution && (
        <div className="rounded-2xl border border-[#C69A50]/35 bg-white p-5 luxury-shadow">
          <h3 className="font-heritage text-xl font-bold text-[#350B0D]">Order Status Distribution</h3>
          <div className="mt-4 h-64 w-full">
            {statusDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusDistribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {statusDistribution.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-[#6B5650]">
                No orders yet
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
