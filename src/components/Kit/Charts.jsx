import { useState } from "react";
import { Box } from "@mui/material";
import { useTheme } from "@mui/material/styles";

import { rupees } from "../../configurations/format";

/* Daily sales bars: one series → one colour, no legend. Thin rounded bars, recessive grid,
   hover tooltip with the exact value. data: [{ date: 'YYYY-MM-DD', total, orders }] */
export function SalesBars({ data, height = 240 }) {
    const { brand } = useTheme();
    const [hover, setHover] = useState(null);
    const W = 760;
    const H = height;
    const padL = 48;
    const padB = 26;
    const padT = 10;
    const max = Math.max(100, ...data.map((d) => d.total));
    const step = Math.pow(10, Math.floor(Math.log10(max)));
    const top = Math.ceil(max / step) * step;
    const ticks = [0, top / 2, top];
    const bw = (W - padL) / data.length;
    const barW = Math.max(4, Math.min(28, bw * 0.56));
    const y = (v) => padT + (H - padT - padB) * (1 - v / top);
    const fmt = (t) => (t >= 1000 ? `₹${(t / 1000).toLocaleString("en-IN", { maximumFractionDigits: 1 })}k` : `₹${t}`);
    const every = Math.ceil(data.length / 7);

    return (
        <Box sx={{ position: "relative" }}>
            <Box component="svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Sales per day" sx={{ width: "100%", height: "auto", display: "block" }} onMouseLeave={() => setHover(null)}>
                {ticks.map((t) => (
                    <g key={t}>
                        <line x1={padL} x2={W} y1={y(t)} y2={y(t)} stroke={brand.color.line} strokeDasharray={t ? "3 4" : "0"} />
                        <text x={padL - 10} y={y(t) + 4} textAnchor="end" fontSize="11" fill={brand.color.inkMuted} fontFamily={brand.font.body}>{fmt(t)}</text>
                    </g>
                ))}
                {data.map((d, i) => {
                    const x = padL + i * bw + (bw - barW) / 2;
                    const h = Math.max(0, H - padB - y(d.total));
                    const r = Math.min(4, barW / 2, h);
                    return (
                        <g key={d.date} onMouseEnter={() => setHover(i)}>
                            <rect x={padL + i * bw} y={padT} width={bw} height={H - padT - padB} fill={hover === i ? brand.color.surface : "transparent"} />
                            {d.total > 0 ? (
                                <path d={`M${x},${H - padB} v${-(h - r)} q0,${-r} ${r},${-r} h${barW - 2 * r} q${r},0 ${r},${r} v${h - r} z`} fill={hover === i ? brand.color.accentDark : brand.color.accent} />
                            ) : (
                                <rect x={x} y={H - padB - 2} width={barW} height={2} rx={1} fill={brand.color.line} />
                            )}
                            {i % every === 0 && (
                                <text x={padL + i * bw + bw / 2} y={H - 8} textAnchor="middle" fontSize="11" fill={brand.color.inkMuted} fontFamily={brand.font.body}>
                                    {new Date(`${d.date}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                                </text>
                            )}
                        </g>
                    );
                })}
            </Box>
            {hover != null && (
                <Box sx={{ position: "absolute", top: 0, left: `${((padL + hover * bw + bw / 2) / W) * 100}%`, transform: "translateX(-50%)", pointerEvents: "none", bgcolor: brand.color.ink, color: brand.color.white, px: 1.25, py: 0.75, borderRadius: "8px", fontSize: 12, whiteSpace: "nowrap", boxShadow: brand.shadow.lift }}>
                    <Box sx={{ opacity: 0.7 }}>{new Date(`${data[hover].date}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</Box>
                    <strong>{rupees(data[hover].total)}</strong> · {data[hover].orders} {data[hover].orders === 1 ? "order" : "orders"}
                </Box>
            )}
        </Box>
    );
}
