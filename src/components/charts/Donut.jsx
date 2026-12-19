import React from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { ChartTooltip, useThemeColors } from "../ui";

export default function Donut({ data, center, sub, size = 150, formatter }) {
  const c = useThemeColors();
  const has = data.some((d) => d.value > 0);
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <ResponsiveContainer>
        <PieChart>
          <Pie data={has ? data : [{ name: "None", value: 1, color: "track" }]} dataKey="value" nameKey="name" innerRadius="70%" outerRadius="100%" paddingAngle={has ? 3 : 0} cornerRadius={6} stroke="none" animationDuration={700}>
            {(has ? data : [{ color: "track" }]).map((d, i) => <Cell key={i} fill={c[d.color] || c.track} />)}
          </Pie>
          {has && <Tooltip content={<ChartTooltip formatter={formatter} />} />}
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
        <div><p className="text-lg font-semibold num">{center}</p>{sub && <p className="text-[11px] text-muted">{sub}</p>}</div>
      </div>
    </div>
  );
}
