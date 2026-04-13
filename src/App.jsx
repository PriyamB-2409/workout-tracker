import { useState, useEffect } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const PROGRESSION = [
  { minReps: 8, add: 5.0, label: "+5 kg" },
  { minReps: 7, add: 2.5, label: "+2.5 kg" },
  { minReps: 6, add: 1.25, label: "+1.25 kg" },
  { minReps: 5, add: 0.5, label: "+0.5 kg" },
];

function getProgression(lastSetReps) {
  if (lastSetReps === "" || lastSetReps === null) return null;
  const r = parseInt(lastSetReps);
  if (isNaN(r)) return null;
  for (const p of PROGRESSION) {
    if (r >= p.minReps) return p;
  }
  return { add: 0, label: "No change (<5 reps)" };
}

const EMPTY_ROW = () => ({
  id: Date.now() + Math.random(),
  date: new Date().toISOString().split("T")[0],
  weight: "",
  set1: "",
  set2: "",
  set3: "",
  notes: "",
});

const EXERCISES = ["Pull-ups", "Dips"];

const COLORS = {
  "Pull-ups": { accent: "#4ade80", glow: "rgba(74,222,128,0.15)" },
  "Dips": { accent: "#f97316", glow: "rgba(249,115,22,0.15)" },
};

const STORAGE_KEY = "workout_progression_log_v1";

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return { "Pull-ups": [EMPTY_ROW()], "Dips": [EMPTY_ROW()] };
}

function saveData(data) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (e) {}
}

const CustomTooltip = ({ active, payload, color }) => {
  if (active && payload && payload.length) {
    const d = payload[0].payload;
    return (
      <div style={{ background: "#141414", border: `1px solid ${color}44`, borderRadius: 8, padding: "10px 14px", fontSize: 12, fontFamily: "'DM Mono', monospace" }}>
        <div style={{ color: "#555", marginBottom: 4, fontSize: 10 }}>{d.date}</div>
        <div style={{ color, fontWeight: 700, fontSize: 15 }}>{d.weight} kg</div>
        {(d.set1 || d.set2 || d.set3) && <div style={{ color: "#666", marginTop: 4 }}>Sets: {[d.set1, d.set2, d.set3].filter(Boolean).join(", ")} reps</div>}
        {d.notes && <div style={{ color: "#555", fontStyle: "italic", marginTop: 4 }}>"{d.notes}"</div>}
      </div>
    );
  }
  return null;
};

// Responsive hook
function useIsMobile() {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 640);
  useEffect(() => {
    const fn = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener("resize", fn);
    return () => window.removeEventListener("resize", fn);
  }, []);
  return isMobile;
}

export default function App() {
  const [activeTab, setActiveTab] = useState("Pull-ups");
  const [data, setData] = useState(loadData);
  const [view, setView] = useState("log");
  const isMobile = useIsMobile();

  useEffect(() => { saveData(data); }, [data]);

  const rows = data[activeTab];
  const color = COLORS[activeTab];

  const updateRow = (id, field, value) => {
    setData(prev => ({ ...prev, [activeTab]: prev[activeTab].map(r => r.id === id ? { ...r, [field]: value } : r) }));
  };
  const addRow = () => {
    setData(prev => ({ ...prev, [activeTab]: [...prev[activeTab], EMPTY_ROW()] }));
  };
  const deleteRow = (id) => {
    setData(prev => ({ ...prev, [activeTab]: prev[activeTab].filter(r => r.id !== id) }));
  };

  const chartData = [...rows]
    .filter(r => r.weight !== "" && r.date !== "")
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .map(r => ({ date: r.date, weight: parseFloat(r.weight), set1: r.set1, set2: r.set2, set3: r.set3, notes: r.notes }));

  const hasChartData = chartData.length >= 1;
  const maxWeight = hasChartData ? Math.max(...chartData.map(d => d.weight)) : 0;
  const minWeight = hasChartData ? Math.min(...chartData.map(d => d.weight)) : 0;
  const totalGain = hasChartData ? (maxWeight - chartData[0].weight).toFixed(2).replace(/\.?0+$/, "") : 0;

  const last = [...rows].reverse().find(r => r.set3 !== "");
  const lastProg = last ? getProgression(last.set3) : null;

  const pad = isMobile ? "16px" : "32px";

  return (
    <div style={{ minHeight: "100vh", background: "#0a0a0a", fontFamily: "'DM Mono', 'Courier New', monospace" }}>

      {/* Header */}
      <div style={{ padding: `28px ${pad} 0`, borderBottom: "1px solid #1a1a1a" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 4 }}>
            <span style={{ fontSize: 10, letterSpacing: "0.2em", color: "#555", textTransform: "uppercase" }}>Weighted</span>
            <h1 style={{ fontSize: isMobile ? 20 : 26, fontWeight: 700, color: "#f0f0f0", margin: 0, letterSpacing: "-0.02em" }}>Progression Log</h1>
          </div>
          <p style={{ color: "#444", fontSize: 11, margin: "0 0 16px", letterSpacing: "0.04em" }}>Last set reps → weight added next session</p>

          {/* Legend */}
          <div style={{ display: "flex", gap: isMobile ? 10 : 16, marginBottom: 16, padding: "8px 12px", background: "#111", borderRadius: 8, border: "1px solid #1e1e1e", flexWrap: "wrap" }}>
            {PROGRESSION.map(p => (
              <div key={p.minReps} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <span style={{ fontSize: 10, color: "#777" }}>{p.minReps}r</span>
                <span style={{ color: "#2a2a2a", fontSize: 10 }}>→</span>
                <span style={{ fontSize: 10, color: color.accent, fontWeight: 600 }}>{p.label}</span>
              </div>
            ))}
          </div>

          {/* Tabs + View toggle */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            <div style={{ display: "flex" }}>
              {EXERCISES.map(ex => {
                const c = COLORS[ex];
                const isActive = activeTab === ex;
                return (
                  <button key={ex} onClick={() => setActiveTab(ex)} style={{
                    padding: isMobile ? "8px 14px" : "9px 22px",
                    background: isActive ? "#0a0a0a" : "transparent",
                    border: "1px solid", borderColor: isActive ? c.accent : "#222",
                    borderBottom: isActive ? "1px solid #0a0a0a" : "1px solid #222",
                    color: isActive ? c.accent : "#444",
                    cursor: "pointer", fontSize: isMobile ? 11 : 12, fontFamily: "inherit",
                    fontWeight: isActive ? 700 : 400, letterSpacing: "0.06em",
                    borderRadius: "6px 6px 0 0", marginBottom: -1, transition: "all 0.15s",
                  }}>{ex.toUpperCase()}</button>
                );
              })}
            </div>
            <div style={{ display: "flex", gap: 4, marginBottom: 1 }}>
              {["log", "chart"].map(v => (
                <button key={v} onClick={() => setView(v)} style={{
                  padding: isMobile ? "6px 10px" : "7px 16px",
                  background: view === v ? color.glow : "transparent",
                  border: `1px solid ${view === v ? color.accent + "55" : "#222"}`,
                  color: view === v ? color.accent : "#444",
                  cursor: "pointer", fontSize: 10, fontFamily: "inherit",
                  letterSpacing: "0.08em", borderRadius: 6, transition: "all 0.15s", textTransform: "uppercase",
                }}>{v === "log" ? "📋 Log" : "📈 Chart"}</button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: `20px ${pad}` }}>

        {/* ── LOG VIEW ── */}
        {view === "log" && (
          <>
            {/* Desktop column headers */}
            {!isMobile && (
              <div style={{ display: "grid", gridTemplateColumns: "120px 85px 68px 68px 68px 140px 1fr 36px", gap: 8, padding: "0 12px 10px", borderBottom: `1px solid ${color.accent}22` }}>
                {["Date", "Weight (kg)", "Set 1", "Set 2", "Set 3", "Next Session", "Notes", ""].map(h => (
                  <div key={h} style={{ fontSize: 10, color: "#444", textTransform: "uppercase", letterSpacing: "0.15em", fontWeight: 600 }}>{h}</div>
                ))}
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 8 }}>
              {rows.map(row => {
                const prog = getProgression(row.set3);
                const isGood = prog && prog.add > 0;

                // ── MOBILE CARD ──
                if (isMobile) {
                  return (
                    <div key={row.id} style={{ background: "#111", borderRadius: 10, border: `1px solid ${isGood ? color.accent + "33" : "#1a1a1a"}`, padding: "14px", position: "relative" }}>
                      {/* Delete button */}
                      <button onClick={() => deleteRow(row.id)} style={{ position: "absolute", top: 10, right: 10, background: "none", border: "none", color: "#333", cursor: "pointer", fontSize: 18, padding: 2, fontFamily: "inherit" }}
                        onTouchStart={e => e.target.style.color = "#ef4444"}
                        onTouchEnd={e => e.target.style.color = "#333"}
                      >×</button>

                      {/* Row 1: Date + Weight */}
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 8 }}>
                        <div>
                          <div style={mobileLabel}>Date</div>
                          <input type="date" value={row.date} onChange={e => updateRow(row.id, "date", e.target.value)} style={{ ...inputStyle, fontSize: 13 }} />
                        </div>
                        <div>
                          <div style={mobileLabel}>Weight (kg)</div>
                          <input type="number" placeholder="e.g. 10" value={row.weight} onChange={e => updateRow(row.id, "weight", e.target.value)} style={{ ...inputStyle, fontSize: 13 }} />
                        </div>
                      </div>

                      {/* Row 2: Set 1, Set 2, Set 3 */}
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 8 }}>
                        {["set1", "set2", "set3"].map((s, i) => (
                          <div key={s}>
                            <div style={mobileLabel}>Set {i + 1}</div>
                            <input type="number" placeholder="reps" value={row[s]} onChange={e => updateRow(row.id, s, e.target.value)}
                              style={{ ...inputStyle, fontSize: 13, borderColor: s === "set3" && prog ? color.accent + "55" : "#1e1e1e" }} />
                          </div>
                        ))}
                      </div>

                      {/* Row 3: Next session + Notes */}
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                        <div>
                          <div style={mobileLabel}>Next Session</div>
                          <div style={{ padding: "8px 10px", background: isGood ? color.glow : "#0d0d0d", borderRadius: 6, border: `1px solid ${isGood ? color.accent + "44" : "#1e1e1e"}`, fontSize: 13, fontWeight: 700, color: prog ? (prog.add > 0 ? color.accent : "#666") : "#333" }}>
                            {prog ? (prog.add > 0 ? (row.weight !== "" ? `${(parseFloat(row.weight) + prog.add).toFixed(2).replace(/\.?0+$/, "")} kg` : prog.label) : prog.label) : "—"}
                          </div>
                        </div>
                        <div>
                          <div style={mobileLabel}>Notes</div>
                          <input type="text" placeholder="felt strong..." value={row.notes} onChange={e => updateRow(row.id, "notes", e.target.value)}
                            style={{ ...inputStyle, fontSize: 13, color: "#777", fontStyle: row.notes ? "normal" : "italic" }} />
                        </div>
                      </div>
                    </div>
                  );
                }

                // ── DESKTOP ROW ──
                return (
                  <div key={row.id}
                    style={{ display: "grid", gridTemplateColumns: "120px 85px 68px 68px 68px 140px 1fr 36px", gap: 8, padding: "10px 12px", background: "#111", borderRadius: 8, border: `1px solid ${isGood ? color.accent + "22" : "#1a1a1a"}`, alignItems: "center", transition: "border-color 0.15s" }}
                    onMouseEnter={e => e.currentTarget.style.borderColor = isGood ? color.accent + "44" : "#2a2a2a"}
                    onMouseLeave={e => e.currentTarget.style.borderColor = isGood ? color.accent + "22" : "#1a1a1a"}
                  >
                    <input type="date" value={row.date} onChange={e => updateRow(row.id, "date", e.target.value)} style={inputStyle} />
                    <input type="number" placeholder="e.g. 10" value={row.weight} onChange={e => updateRow(row.id, "weight", e.target.value)} style={inputStyle} />
                    {["set1", "set2", "set3"].map(s => (
                      <input key={s} type="number" placeholder="reps" value={row[s]} onChange={e => updateRow(row.id, s, e.target.value)}
                        style={{ ...inputStyle, borderColor: s === "set3" && prog ? color.accent + "44" : "#1e1e1e" }} />
                    ))}
                    <div style={{ fontSize: 12, fontWeight: 700, color: prog ? (prog.add > 0 ? color.accent : "#666") : "#333", padding: "6px 10px", background: prog && prog.add > 0 ? color.glow : "transparent", borderRadius: 6, border: `1px solid ${prog && prog.add > 0 ? color.accent + "33" : "transparent"}`, whiteSpace: "nowrap" }}>
                      {prog ? (prog.add > 0 ? (row.weight !== "" ? `${(parseFloat(row.weight) + prog.add).toFixed(2).replace(/\.?0+$/, "")} kg` : prog.label) : prog.label) : "—"}
                    </div>
                    <input type="text" placeholder="e.g. felt strong" value={row.notes} onChange={e => updateRow(row.id, "notes", e.target.value)}
                      style={{ ...inputStyle, color: "#777", fontStyle: row.notes ? "normal" : "italic" }} />
                    <button onClick={() => deleteRow(row.id)}
                      style={{ background: "none", border: "none", color: "#333", cursor: "pointer", fontSize: 16, padding: 4, borderRadius: 4, fontFamily: "inherit" }}
                      onMouseEnter={e => e.target.style.color = "#ef4444"}
                      onMouseLeave={e => e.target.style.color = "#333"}
                    >×</button>
                  </div>
                );
              })}
            </div>

            <button onClick={addRow} style={{ marginTop: 12, padding: "12px 20px", background: "transparent", border: `1px dashed ${color.accent}55`, color: color.accent, borderRadius: 8, cursor: "pointer", fontSize: 12, fontFamily: "inherit", letterSpacing: "0.1em", width: "100%", transition: "all 0.15s" }}
              onMouseEnter={e => { e.target.style.background = color.glow; e.target.style.borderColor = color.accent; }}
              onMouseLeave={e => { e.target.style.background = "transparent"; e.target.style.borderColor = color.accent + "55"; }}
            >+ ADD SESSION</button>
          </>
        )}

        {/* ── CHART VIEW ── */}
        {view === "chart" && (
          <div>
            {!hasChartData ? (
              <div style={{ textAlign: "center", padding: "80px 0", color: "#333", fontSize: 13 }}>
                No data yet — add some sessions in the Log tab first.
              </div>
            ) : (
              <>
                {/* Stats */}
                <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(4, 1fr)", gap: 10, marginBottom: 20 }}>
                  {[
                    { label: "Sessions", value: chartData.length },
                    { label: "Starting", value: `${chartData[0].weight} kg` },
                    { label: "Current", value: `${chartData[chartData.length - 1].weight} kg` },
                    { label: "Total Gain", value: `+${totalGain} kg`, highlight: true },
                  ].map(stat => (
                    <div key={stat.label} style={{ padding: "12px 14px", background: "#111", borderRadius: 10, border: `1px solid ${stat.highlight ? color.accent + "44" : "#1a1a1a"}` }}>
                      <div style={{ fontSize: 9, color: "#444", textTransform: "uppercase", letterSpacing: "0.15em", marginBottom: 6 }}>{stat.label}</div>
                      <div style={{ fontSize: isMobile ? 16 : 18, fontWeight: 700, color: stat.highlight ? color.accent : "#ccc" }}>{stat.value}</div>
                    </div>
                  ))}
                </div>

                {/* Chart */}
                <div style={{ background: "#111", borderRadius: 12, border: "1px solid #1a1a1a", padding: "20px 12px 12px" }}>
                  <div style={{ fontSize: 10, color: "#444", textTransform: "uppercase", letterSpacing: "0.15em", marginBottom: 16, paddingLeft: 6 }}>
                    {activeTab} — Weight Over Time
                  </div>
                  <ResponsiveContainer width="100%" height={isMobile ? 220 : 300}>
                    <LineChart data={chartData} margin={{ top: 5, right: 16, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1a1a1a" vertical={false} />
                      <XAxis dataKey="date" tick={{ fill: "#444", fontSize: 9, fontFamily: "DM Mono, monospace" }} axisLine={false} tickLine={false}
                        tickFormatter={d => { const dt = new Date(d + "T00:00:00"); return `${dt.toLocaleString("default", { month: "short" })} ${dt.getDate()}`; }} />
                      <YAxis tick={{ fill: "#444", fontSize: 9, fontFamily: "DM Mono, monospace" }} axisLine={false} tickLine={false}
                        tickFormatter={v => `${v}kg`} domain={[Math.max(0, minWeight - 2), maxWeight + 3]} width={40} />
                      <Tooltip content={<CustomTooltip color={color.accent} />} />
                      <Line type="monotone" dataKey="weight" stroke={color.accent} strokeWidth={2}
                        dot={{ fill: color.accent, r: 4, strokeWidth: 0 }}
                        activeDot={{ r: 6, fill: color.accent, stroke: "#0a0a0a", strokeWidth: 2 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                {/* Session history */}
                <div style={{ marginTop: 14, background: "#111", borderRadius: 12, border: "1px solid #1a1a1a", padding: "16px" }}>
                  <div style={{ fontSize: 10, color: "#444", textTransform: "uppercase", letterSpacing: "0.15em", marginBottom: 12 }}>Session History</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {[...chartData].reverse().map((d, i) => {
                      const p = getProgression(d.set3);
                      return (
                        <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", borderRadius: 8, background: "#0d0d0d", border: "1px solid #1a1a1a", flexWrap: "wrap" }}>
                          <span style={{ fontSize: 10, color: "#444", minWidth: 55 }}>
                            {(() => { const dt = new Date(d.date + "T00:00:00"); return `${dt.toLocaleString("default", { month: "short" })} ${dt.getDate()}`; })()}
                          </span>
                          <span style={{ fontWeight: 700, color: "#ccc", fontSize: 12 }}>{d.weight} kg</span>
                          <span style={{ color: "#555", fontSize: 11 }}>{[d.set1, d.set2, d.set3].filter(Boolean).join(" · ")} reps</span>
                          {p && p.add > 0 && <span style={{ marginLeft: "auto", fontSize: 11, color: color.accent, fontWeight: 600 }}>{p.label} next</span>}
                          {d.notes && <span style={{ fontSize: 11, color: "#444", fontStyle: "italic" }}>"{d.notes}"</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Last session bar */}
        {last && lastProg && (
          <div style={{ marginTop: 20, padding: "14px 16px", background: "#111", border: `1px solid ${color.accent}33`, borderRadius: 10, display: "flex", alignItems: "flex-start", gap: 12 }}>
            <div style={{ width: 7, height: 7, borderRadius: "50%", background: color.accent, boxShadow: `0 0 8px ${color.accent}`, flexShrink: 0, marginTop: 4 }} />
            <div>
              <div style={{ fontSize: 9, color: "#555", letterSpacing: "0.15em", textTransform: "uppercase", marginBottom: 4 }}>Last logged · {last.date}</div>
              <div style={{ fontSize: isMobile ? 11 : 12, color: "#ccc", lineHeight: 1.6 }}>
                {activeTab} · <span style={{ color: "#888" }}>{last.weight} kg</span> · Sets: {last.set1}, {last.set2}, <span style={{ color: color.accent, fontWeight: 700 }}>{last.set3}</span>
                <span style={{ marginLeft: 8, color: color.accent, fontWeight: 700 }}>
                  → {lastProg.label} next
                  {last.weight !== "" && lastProg.add > 0 && ` (${(parseFloat(last.weight) + lastProg.add).toFixed(2).replace(/\.?0+$/, "")} kg)`}
                </span>
                {last.notes && <span style={{ marginLeft: 8, color: "#555", fontStyle: "italic" }}>· "{last.notes}"</span>}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const inputStyle = {
  background: "#0d0d0d",
  border: "1px solid #1e1e1e",
  borderRadius: 6,
  color: "#ccc",
  padding: "7px 8px",
  fontSize: 12,
  fontFamily: "'DM Mono', 'Courier New', monospace",
  width: "100%",
  boxSizing: "border-box",
  outline: "none",
};

const mobileLabel = {
  fontSize: 9,
  color: "#444",
  textTransform: "uppercase",
  letterSpacing: "0.12em",
  marginBottom: 5,
  fontWeight: 600,
};