import React, { useState } from "react";

export function DepartmentStatsChart({ data }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!data || data.length === 0) {
    return <div className="no-chart-data" style={{ padding: "20px", color: "var(--text-muted)" }}>No data available for statistics.</div>;
  }

  // Dimensions
  const width = 450;
  const height = 260;
  const paddingLeft = 50;
  const paddingRight = 20;
  const paddingTop = 30;
  const paddingBottom = 45;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  const maxVal = Math.max(...data.map(d => d.count), 5);

  return (
    <div className="svg-chart-wrapper" style={{ minHeight: "220px" }}>
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%">
        {/* Y Axis Lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
          const y = paddingTop + chartHeight * (1 - ratio);
          const val = Math.round(maxVal * ratio);
          return (
            <g key={idx}>
              <line
                x1={paddingLeft}
                y1={y}
                x2={width - paddingRight}
                y2={y}
                stroke="var(--border-color)"
                strokeDasharray="4 4"
                strokeWidth="1"
              />
              <text
                x={paddingLeft - 10}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="var(--text-muted)"
              >
                {val}
              </text>
            </g>
          );
        })}

        {/* Bars */}
        {data.map((item, idx) => {
          const barWidth = Math.min(45, chartWidth / data.length - 15);
          const spacing = chartWidth / data.length;
          const x = paddingLeft + idx * spacing + (spacing - barWidth) / 2;
          const barHeight = (item.count / maxVal) * chartHeight;
          const y = paddingTop + chartHeight - barHeight;

          const isHovered = hoveredIdx === idx;

          return (
            <g key={idx}>
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={Math.max(barHeight, 4)}
                rx="6"
                fill={isHovered ? "var(--primary)" : "var(--secondary)"}
                opacity={isHovered ? 1 : 0.8}
                style={{
                  transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                  cursor: "pointer",
                  filter: isHovered ? "drop-shadow(0 4px 10px var(--primary-glow))" : "none"
                }}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
              <text
                x={x + barWidth / 2}
                y={paddingTop + chartHeight + 20}
                textAnchor="middle"
                fontSize="10"
                fill="var(--text-muted)"
                transform={`rotate(-12, ${x + barWidth / 2}, ${paddingTop + chartHeight + 20})`}
              >
                {item.department || "General"}
              </text>

              {isHovered && (
                <g>
                  <rect
                    x={x + barWidth / 2 - 25}
                    y={y - 30}
                    width="50"
                    height="20"
                    rx="4"
                    fill="var(--bg-secondary)"
                    stroke="var(--primary)"
                    strokeWidth="1"
                  />
                  <text
                    x={x + barWidth / 2}
                    y={y - 16}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="bold"
                    fill="var(--text-main)"
                  >
                    {item.count}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function EnrollmentMetricsChart({ data }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!data || data.length === 0) {
    return <div className="no-chart-data" style={{ padding: "20px", color: "var(--text-muted)" }}>No enrollment status data.</div>;
  }

  const total = data.reduce((sum, d) => sum + d.value, 0);

  // Dimensions
  const width = 300;
  const height = 260;
  const cx = width / 2;
  const cy = height / 2 - 10;
  const r = 65;
  const strokeWidth = 20;

  let currentAngle = 0;

  return (
    <div className="svg-chart-wrapper doughnut-chart" style={{ minHeight: "220px" }}>
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%">
        {data.map((item, idx) => {
          if (item.value === 0 || total === 0) return null;
          const percentage = item.value / total;
          const angle = percentage * 360;

          // Arc parameters
          const startAngle = currentAngle;
          const endAngle = currentAngle + angle;
          currentAngle = endAngle;

          // Convert polar to cartesian coordinates
          const rad = Math.PI / 180;
          const x1 = cx + r * Math.cos(startAngle * rad);
          const y1 = cy + r * Math.sin(startAngle * rad);
          const x2 = cx + r * Math.cos(endAngle * rad);
          const y2 = cy + r * Math.sin(endAngle * rad);

          const largeArcFlag = angle > 180 ? 1 : 0;

          const palette = ["var(--success)", "var(--warning)", "var(--primary)", "var(--secondary)"];
          const color = palette[idx % palette.length];

          const isHovered = hoveredIdx === idx;

          return (
            <path
              key={idx}
              d={`M ${x1} ${y1} A ${r} ${r} 0 ${largeArcFlag} 1 ${x2} ${y2}`}
              fill="none"
              stroke={color}
              strokeWidth={isHovered ? strokeWidth + 6 : strokeWidth}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              style={{
                transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                cursor: "pointer",
                filter: isHovered ? `drop-shadow(0 0 8px ${color}80)` : "none"
              }}
            />
          );
        })}

        {/* Center Text */}
        <text
          x={cx}
          y={cy + 4}
          textAnchor="middle"
          fontSize="18"
          fontWeight="bold"
          fill="var(--text-main)"
        >
          {hoveredIdx !== null ? `${data[hoveredIdx].value}` : `${total}`}
        </text>
        <text
          x={cx}
          y={cy + 20}
          textAnchor="middle"
          fontSize="11"
          fill="var(--text-muted)"
        >
          {hoveredIdx !== null ? data[hoveredIdx].status : "Total"}
        </text>

        {/* Legend */}
        <g transform={`translate(${cx - 95}, ${height - 35})`}>
          {data.map((item, idx) => {
            const palette = ["var(--success)", "var(--warning)", "var(--primary)", "var(--secondary)"];
            const color = palette[idx % palette.length];
            return (
              <g key={idx} transform={`translate(${idx * 70}, 0)`}>
                <rect width="10" height="10" rx="2" fill={color} />
                <text x="15" y="9" fontSize="10" fill="var(--text-light)">
                  {item.status}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
