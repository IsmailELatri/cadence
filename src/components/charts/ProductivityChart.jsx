import React from "react";
import { Area, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartTooltip, useThemeColors } from "../ui";

/** Daily score (area, left axis) with tasks completed (line, right axis). */
export default function ProductivityChart({ data, height = 260, markers = [] }) {
  const c = useThemeColors();
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data} margin={{ top: 10, right: 0, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={c.blue} stopOpacity={0.35} />
            <stop offset="100%" stopColor={c.blue} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke={c.grid} strokeDasharray="3 4" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={24} tickMargin={8} />
        <YAxis yAxisId="score" domain={[0, 100]} tickLine={false} axisLine={false} width={44} tickCount={5} />
        <YAxis yAxisId="tasks" orientation="right" tickLine={false} axisLine={false} width={28} allowDecimals={false} tick={{ fill: c.violet, fontSize: 11 }} />
        {markers.map((m) => <ReferenceLine key={m.label + m.x} yAxisId="score" x={m.x} stroke={c.faint} strokeDasharray="2 4" />)}
        <Tooltip cursor={{ stroke: c.faint, strokeWidth: 1 }} content={<ChartTooltip formatter={(v, name) => (name === "Score" ? `${v}/100` : v)} />} />
        <Area yAxisId="score" type="monotone" dataKey="score" name="Score" stroke={c.blue} strokeWidth={2.2} fill="url(#scoreFill)" activeDot={{ r: 4, strokeWidth: 2, stroke: c.surface }} animationDuration={700} />
        <Line yAxisId="tasks" type="monotone" dataKey="tasks" name="Tasks done" stroke={c.violet} strokeWidth={2} dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: c.surface }} animationDuration={700} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
