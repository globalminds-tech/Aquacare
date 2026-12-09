"use client";

import * as React from "react";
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
import { formatINR } from "@aquacare/ui/lib/format";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@aquacare/ui/components/ui/card";

const STATUS_COLORS: Record<string, string> = {
  DELIVERED: "#2F9E28",
  SHIPPED: "#0EA5E9",
  OUT_FOR_DELIVERY: "#38BDF8",
  PACKED: "#0A12A1",
  CONFIRMED: "#3B82F6",
  PENDING: "#F59E0B",
  CANCELLED: "#E52A30",
  RETURNED: "#64748B",
  REFUNDED: "#94A3B8",
};

function formatCurrencyValue(value: unknown) {
  return formatINR(Number(value) || 0);
}

export function DashboardCharts({
  salesSeries,
  statusSeries,
  categoryRevenue,
  brandRevenue,
}: {
  salesSeries: Array<{ date: string; revenue: number; orders: number; views: number }>;
  statusSeries: Array<{ status: string; count: number }>;
  categoryRevenue: Array<{ name: string; revenue: number }>;
  brandRevenue: Array<{ name: string; revenue: number }>;
}) {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Sales &amp; Traffic Trend (Last 30 Days)</CardTitle>
          <CardDescription>Daily revenue (INR) alongside tracked product views</CardDescription>
        </CardHeader>
        <CardContent className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={salesSeries}>
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0A12A1" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#0A12A1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#DCE7F7" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#4A5578" }} minTickGap={16} />
              <YAxis
                yAxisId="left"
                tick={{ fontSize: 11, fill: "#4A5578" }}
                tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "#0EA5E9" }}
              />
              <Tooltip
                formatter={(value, name) =>
                  name === "Revenue (₹)" ? [formatCurrencyValue(value), name] : [Number(value) || 0, name]
                }
              />
              <Area
                yAxisId="left"
                type="monotone"
                dataKey="revenue"
                name="Revenue (₹)"
                stroke="#0A12A1"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#revGrad)"
              />
              <Area
                yAxisId="right"
                type="monotone"
                dataKey="views"
                name="Daily Views"
                stroke="#0EA5E9"
                strokeWidth={2}
                fillOpacity={0}
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Orders by Status</CardTitle>
          <CardDescription>Live order pipeline distribution</CardDescription>
        </CardHeader>
        <CardContent className="h-72 flex items-center justify-center">
          {statusSeries.length === 0 ? (
            <p className="text-xs text-muted-foreground">No orders placed yet.</p>
          ) : (
            <>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusSeries}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={96}
                    paddingAngle={3}
                  >
                    {statusSeries.map((entry) => (
                      <Cell
                        key={entry.status}
                        fill={STATUS_COLORS[entry.status] || "#0A12A1"}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="w-44 shrink-0 space-y-1.5 text-xs">
                {statusSeries.map((s) => (
                  <div key={s.status} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 truncate">
                      <span
                        className="size-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: STATUS_COLORS[s.status] || "#0A12A1" }}
                      />
                      <span className="truncate">{s.status}</span>
                    </span>
                    <span className="font-semibold">{s.count}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Revenue by Category</CardTitle>
          <CardDescription>Top performing purifier categories</CardDescription>
        </CardHeader>
        <CardContent className="h-72 flex items-center justify-center">
          {categoryRevenue.length === 0 ? (
            <p className="text-xs text-muted-foreground">No category sales recorded yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryRevenue} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#DCE7F7" />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: "#4A5578" }}
                  tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={130}
                  tick={{ fontSize: 11, fill: "#0F1740" }}
                />
                <Tooltip formatter={(value, name) => [formatCurrencyValue(value), name]} />
                <Bar dataKey="revenue" name="Revenue (₹)" fill="#0A12A1" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Revenue by Brand</CardTitle>
          <CardDescription>Sales contribution across authorized brands</CardDescription>
        </CardHeader>
        <CardContent className="h-72 flex items-center justify-center">
          {brandRevenue.length === 0 ? (
            <p className="text-xs text-muted-foreground">No brand sales recorded yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={brandRevenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="#DCE7F7" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#4A5578" }} />
                <YAxis
                  tick={{ fontSize: 11, fill: "#4A5578" }}
                  tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`}
                />
                <Tooltip formatter={(value, name) => [formatCurrencyValue(value), name]} />
                <Bar dataKey="revenue" name="Revenue (₹)" fill="#2F9E28" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
