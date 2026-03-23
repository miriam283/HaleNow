"use client";
import { useState, useEffect, useCallback } from "react";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const DAY_DE = { Monday: "Mo", Tuesday: "Di", Wednesday: "Mi", Thursday: "Do", Friday: "Fr", Saturday: "Sa", Sunday: "So" };

function getColor(value) {
  if (value === null || value === undefined) return { bg: "#1a1d27", text: "#333", label: null };
  if (value >= 80) return { bg: "#14532d", border: "#16a34a", text: "#4ade80", label: "Top" };
  if (value >= 60) return { bg: "#1a3a1a", border: "#22c55e", text: "#86efac", label: "Good" };
  if (value >= 40) return { bg: "#3a2a00", border: "#ca8a04", text: "#fbbf24", label: "Medium" };
  if (value >= 20) return { bg: "#3a1a00", border: "#ea580c", text: "#fb923c", label: "Low" };
  if (value > 0) return { bg: "#3a0a0a", border: "#dc2626", text: "#f87171", label: "Loss" };
  return { bg: "#1a1d27", text: "#2a2d3a", label: null };
}

export default function HeatmapPage() {
  const [data, setData] = useState({});
  const [studios, setStudios] = useState([]);
  const [selectedStudio, setSelectedStudio] = useState("ALL");
  const [times, setTimes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tooltip, setTooltip] = useState(null);

  const fetchData = useCallback(async (studio) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/heatmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studio }),
      });
      const json = await res.json();
      if (json.error) throw new Error(json.error);

      if (json.studios?.length) setStudios(json.studios);

      // Build lookup: {day: {time: {auslastung, klassen, buchungen}}}
      const lookup = {};
      const timeSet = new Set();
      for (const row of json.rows) {
        const [day, time, auslastung, klassen, buchungen, kap] = row;
        if (!lookup[day]) lookup[day] = {};
        lookup[day][time] = { auslastung: parseFloat(auslastung), klassen, buchungen, kapazitaet: Math.round(kap) };
        timeSet.add(time);
      }
      const sortedTimes = [...timeSet].sort();
      setTimes(sortedTimes);
      setData(lookup);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(selectedStudio); }, [selectedStudio, fetchData]);

  const legendItems = [
    { label: "Keine Daten", bg: "#1a1d27", text: "#333" },
    { label: "Loss (<20%)", bg: "#3a0a0a", border: "#dc2626", text: "#f87171" },
    { label: "Low (20–40%)", bg: "#3a1a00", border: "#ea580c", text: "#fb923c" },
    { label: "Medium (40–60%)", bg: "#3a2a00", border: "#ca8a04", text: "#fbbf24" },
    { label: "Good (60–80%)", bg: "#1a3a1a", border: "#22c55e", text: "#86efac" },
    { label: "Top (≥80%)", bg: "#14532d", border: "#16a34a", text: "#4ade80" },
  ];

  return (
    <div style={{ minHeight: "100vh", background: "#0f1117", color: "#e2e8f0", padding: "32px 24px" }}>
      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
          <div style={{ width: 8, height: 32, background: "#4ade80", borderRadius: 4 }} />
          <h1 style={{ margin: 0, fontSize: 26, fontWeight: 600, letterSpacing: "-0.5px", color: "#f1f5f9" }}>
            Auslastung Heatmap
          </h1>
        </div>
        <p style={{ margin: "0 0 0 20px", color: "#64748b", fontSize: 13 }}>
          Durchschnittliche Auslastung pro Wochentag & Uhrzeit · letzte 30 Tage
        </p>
      </div>

      {/* Studio selector */}
      <div style={{ marginBottom: 28, display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <span style={{ fontSize: 12, color: "#64748b", fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.08em" }}>Studio</span>
        <select
          value={selectedStudio}
          onChange={(e) => setSelectedStudio(e.target.value)}
          style={{
            background: "#1e2130", border: "1px solid #2d3148", borderRadius: 8,
            color: "#e2e8f0", padding: "8px 14px", fontSize: 13, cursor: "pointer", outline: "none",
            minWidth: 220,
          }}
        >
          <option value="ALL">Alle Studios</option>
          {studios.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <button
          onClick={() => fetchData(selectedStudio)}
          style={{
            background: "#1e2130", border: "1px solid #2d3148", borderRadius: 8,
            color: "#94a3b8", padding: "8px 14px", fontSize: 12, cursor: "pointer",
          }}
        >
          ↺ Aktualisieren
        </button>
      </div>

      {/* Error */}
      {error && (
        <div style={{ background: "#3a0a0a", border: "1px solid #dc2626", borderRadius: 10, padding: "12px 16px", marginBottom: 24, color: "#f87171", fontSize: 13 }}>
          Fehler: {error}
        </div>
      )}

      {/* Loading */}
      {loading ? (
        <div style={{ display: "flex", alignItems: "center", gap: 12, color: "#64748b", fontSize: 14, padding: "60px 0" }}>
          <div style={{ width: 20, height: 20, border: "2px solid #2d3148", borderTopColor: "#4ade80", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
          Daten werden geladen...
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      ) : (
        <>
          {/* Heatmap */}
          <div style={{ overflowX: "auto", borderRadius: 16, border: "1px solid #1e2130", background: "#131620" }}>
            <table style={{ borderCollapse: "collapse", width: "100%", minWidth: 800 }}>
              <thead>
                <tr>
                  <th style={{ padding: "14px 16px", textAlign: "left", fontSize: 11, color: "#475569", fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.08em", borderBottom: "1px solid #1e2130", width: 60 }}>
                    Tag
                  </th>
                  {times.map((t) => (
                    <th key={t} style={{ padding: "14px 8px", textAlign: "center", fontSize: 11, color: "#475569", fontWeight: 500, borderBottom: "1px solid #1e2130", minWidth: 64 }}>
                      {t}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {DAYS.map((day, di) => (
                  <tr key={day} style={{ borderBottom: di < DAYS.length - 1 ? "1px solid #1a1d27" : "none" }}>
                    <td style={{ padding: "10px 16px", fontSize: 13, color: "#94a3b8", fontWeight: 500 }}>
                      {DAY_DE[day]}
                    </td>
                    {times.map((time) => {
                      const cell = data[day]?.[time];
                      const val = cell?.auslastung ?? null;
                      const { bg, border, text } = getColor(val);
                      return (
                        <td key={time} style={{ padding: "6px 4px", textAlign: "center" }}>
                          {val !== null ? (
                            <div
                              onMouseEnter={(e) => setTooltip({ day, time, cell, x: e.clientX, y: e.clientY })}
                              onMouseLeave={() => setTooltip(null)}
                              style={{
                                background: bg,
                                border: `1px solid ${border || "#2a2d3a"}`,
                                borderRadius: 8,
                                padding: "10px 6px",
                                cursor: "default",
                                transition: "transform 0.1s",
                                userSelect: "none",
                              }}
                              onMouseOver={(e) => e.currentTarget.style.transform = "scale(1.05)"}
                              onMouseOut={(e) => e.currentTarget.style.transform = "scale(1)"}
                            >
                              <div style={{ fontSize: 13, fontWeight: 600, color: text, fontFamily: "'DM Mono', monospace" }}>
                                {val}%
                              </div>
                            </div>
                          ) : (
                            <div style={{ width: "100%", height: 42, background: "#1a1d27", borderRadius: 8, opacity: 0.3 }} />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Tooltip */}
          {tooltip && (
            <div style={{
              position: "fixed", top: tooltip.y - 110, left: tooltip.x + 12,
              background: "#1e2130", border: "1px solid #2d3148", borderRadius: 10,
              padding: "12px 16px", fontSize: 12, color: "#e2e8f0", pointerEvents: "none",
              boxShadow: "0 8px 32px rgba(0,0,0,0.5)", zIndex: 1000, minWidth: 160,
            }}>
              <div style={{ fontWeight: 600, marginBottom: 8, color: "#f1f5f9" }}>
                {DAY_DE[tooltip.day]}, {tooltip.time} Uhr
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ color: "#4ade80" }}>⬤ Auslastung: <strong>{tooltip.cell.auslastung}%</strong></span>
                <span style={{ color: "#94a3b8" }}>Klassen: {tooltip.cell.klassen}</span>
                <span style={{ color: "#94a3b8" }}>Aktive Buchungen: {tooltip.cell.buchungen}</span>
                <span style={{ color: "#94a3b8" }}>Ø Kapazität: {tooltip.cell.kapazitaet}</span>
              </div>
            </div>
          )}

          {/* Legend */}
          <div style={{ marginTop: 24, display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center" }}>
            <span style={{ fontSize: 11, color: "#475569", textTransform: "uppercase", letterSpacing: "0.08em" }}>Legende</span>
            {legendItems.map((item) => (
              <div key={item.label} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <div style={{ width: 14, height: 14, background: item.bg, border: `1px solid ${item.border || "#2a2d3a"}`, borderRadius: 3 }} />
                <span style={{ fontSize: 11, color: "#64748b" }}>{item.label}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
