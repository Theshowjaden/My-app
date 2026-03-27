"use client";

import { useState, useEffect } from "react";

const CHECKLIST_STEPS = [
  "Trend confirmed — clear lower highs + lower lows on HTF",
  "Clean pullback occurred",
  "First sweep above previous lower high (buy-side liquidity cleared)",
  "Strong bearish displacement — strong bodied or 2+ consecutive candles",
  "Bearish FVG formed from displacement",
  "Price retraced into FVG AND swept the high that printed it (2nd sweep)",
  "Refined entry on 5M — second displacement / smaller FVG visible",
  "Entered at 50% of FVG (limit order — no gut feel)",
  "SL placed above second sweep high",
  "Target set at previous lows — R:R checked before entry",
];

const PAIRS = ["EUR/USD", "GBP/USD", "USD/JPY", "XAU/USD", "GBP/JPY", "EUR/GBP", "Other"];
const SESSIONS = ["London", "New York", "Overlap", "Asia"];
const OUTCOMES = ["Win", "Loss", "Breakeven"];

// Color palette - masculine, bright, bold
const colors = {
  bgDark: "#0d1117",
  bgCard: "#161b22",
  bgCardHover: "#1c2128",
  bgInput: "#0d1117",
  border: "#30363d",
  borderLight: "#21262d",
  
  textPrimary: "#f0f6fc",
  textSecondary: "#8b949e",
  textMuted: "#484f58",
  
  accent: "#2f81f7",
  accentLight: "#58a6ff",
  accentDark: "#1f6feb",
  
  success: "#3fb950",
  successBg: "#0d1f17",
  successBorder: "#238636",
  
  danger: "#f85149",
  dangerBg: "#1f0d0d",
  dangerBorder: "#da3633",
  
  warning: "#d29922",
  warningBg: "#1a1700",
  
  cyan: "#39c5cf",
  orange: "#f0883e",
  
  pending: "#a371f7",
  pendingBg: "#1a1626",
};

interface Trade {
  id: number;
  date: string;
  pair: string;
  session: string;
  checklist: boolean[];
  status: "pending" | "completed";
  outcome: string;
  pips: string;
  r: string;
  fvgViolated: string;
  secondSweepMissed: string;
  notes: string;
}

const emptyTrade = (): Trade => ({
  id: Date.now(),
  date: new Date().toISOString().split("T")[0],
  pair: "",
  session: "",
  checklist: Array(10).fill(false),
  status: "pending",
  outcome: "",
  pips: "",
  r: "",
  fvgViolated: "",
  secondSweepMissed: "",
  notes: "",
});

function getWeekKey(dateStr: string) {
  const d = new Date(dateStr);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  return monday.toISOString().split("T")[0];
}

function groupByWeek(trades: Trade[]) {
  const weeks: Record<string, Trade[]> = {};
  trades.forEach((t) => {
    const key = getWeekKey(t.date);
    if (!weeks[key]) weeks[key] = [];
    weeks[key].push(t);
  });
  return weeks;
}

function weekStats(trades: Trade[]) {
  const completedTrades = trades.filter((t) => t.status === "completed");
  const total = completedTrades.length;
  const followed = completedTrades.filter((t) => t.checklist.every(Boolean));
  const notFollowed = completedTrades.filter((t) => !t.checklist.every(Boolean));
  const winRate = (arr: Trade[]) => {
    const wins = arr.filter((t) => t.outcome === "Win").length;
    return arr.length ? Math.round((wins / arr.length) * 100) : null;
  };
  return {
    total,
    pending: trades.filter((t) => t.status === "pending").length,
    wins: completedTrades.filter((t) => t.outcome === "Win").length,
    losses: completedTrades.filter((t) => t.outcome === "Loss").length,
    be: completedTrades.filter((t) => t.outcome === "Breakeven").length,
    winRateAll: winRate(completedTrades),
    winRateFollowed: winRate(followed),
    winRateNotFollowed: winRate(notFollowed),
    followedCount: followed.length,
    notFollowedCount: notFollowed.length,
  };
}

export default function ForexJournal() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [view, setView] = useState<"log" | "new" | "weekly">("log");
  const [form, setForm] = useState<Trade | null>(null);
  const [saved, setSaved] = useState(false);
  const [expandedTrade, setExpandedTrade] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);
  const [editingTradeId, setEditingTradeId] = useState<number | null>(null);

  useEffect(() => {
    setMounted(true);
    setForm(emptyTrade());
    const stored = localStorage.getItem("trades");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        const migrated = parsed.map((t: Trade) => ({
          ...t,
          status: t.status || (t.outcome ? "completed" : "pending"),
        }));
        setTrades(migrated);
      } catch {
        // ignore parse errors
      }
    }
  }, []);

  function saveTrades(updated: Trade[]) {
    setTrades(updated);
    localStorage.setItem("trades", JSON.stringify(updated));
  }

  function handlePreTradeSubmit() {
    if (!form || !form.pair || !form.session) return;
    const newTrade = { ...form, status: "pending" as const };
    const updated = [newTrade, ...trades];
    saveTrades(updated);
    setForm(emptyTrade());
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      setView("log");
    }, 1200);
  }

  function handlePostTradeSubmit() {
    if (!form || !form.outcome) return;
    const completedTrade = { ...form, status: "completed" as const };
    const updated = trades.map((t) => (t.id === completedTrade.id ? completedTrade : t));
    saveTrades(updated);
    setForm(emptyTrade());
    setEditingTradeId(null);
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      setView("log");
    }, 1200);
  }

  function startPostTradeEdit(trade: Trade) {
    setForm({ ...trade });
    setEditingTradeId(trade.id);
    setView("new");
  }

  function cancelEdit() {
    setForm(emptyTrade());
    setEditingTradeId(null);
  }

  if (!mounted || !form) {
    return (
      <div
        style={{
          minHeight: "100vh",
          minHeight: "100dvh",
          background: colors.bgDark,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ color: colors.textMuted, fontSize: 14, fontFamily: "system-ui, -apple-system, sans-serif" }}>Loading...</div>
      </div>
    );
  }

  function deleteTrade(id: number) {
    saveTrades(trades.filter((t) => t.id !== id));
  }

  const weeks = groupByWeek(trades.filter((t) => t.status === "completed"));
  const weekKeys = Object.keys(weeks).sort((a, b) => b.localeCompare(a));
  const pendingTrades = trades.filter((t) => t.status === "pending");
  const completedTrades = trades.filter((t) => t.status === "completed");

  const isEditing = editingTradeId !== null;

  return (
    <div
      style={{
        minHeight: "100vh",
        minHeight: "100dvh",
        background: colors.bgDark,
        color: colors.textPrimary,
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        paddingBottom: "env(safe-area-inset-bottom, 20px)",
        WebkitTapHighlightColor: "transparent",
      }}
    >
      {/* Header - sticky for easy access */}
      <div
        style={{
          position: "sticky",
          top: 0,
          zIndex: 100,
          borderBottom: `1px solid ${colors.border}`,
          padding: "max(env(safe-area-inset-top, 16px), 16px) 20px 16px",
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          background: colors.bgDark,
          backdropFilter: "blur(10px)",
        }}
      >
        <div>
          <div
            style={{
              fontSize: 10,
              letterSpacing: 3,
              color: colors.accent,
              textTransform: "uppercase",
              marginBottom: 4,
              fontWeight: 600,
            }}
          >
            SMC Trader
          </div>
          <div style={{ fontSize: 24, fontWeight: 700, color: colors.textPrimary, letterSpacing: -0.5 }}>
            Trading Journal
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {pendingTrades.length > 0 && (
            <div
              style={{
                fontSize: 12,
                color: colors.pending,
                fontWeight: 500,
                background: colors.pendingBg,
                padding: "6px 10px",
                borderRadius: 6,
                border: `1px solid ${colors.pending}40`,
              }}
            >
              <span style={{ fontWeight: 700 }}>{pendingTrades.length}</span> open
            </div>
          )}
          <div
            style={{
              fontSize: 12,
              color: colors.textSecondary,
              fontWeight: 500,
              background: colors.bgCard,
              padding: "6px 10px",
              borderRadius: 6,
              border: `1px solid ${colors.border}`,
            }}
          >
            <span style={{ color: colors.accentLight, fontWeight: 700 }}>{completedTrades.length}</span> done
          </div>
        </div>
      </div>

      {/* Nav - larger touch targets */}
      <div 
        style={{ 
          display: "flex", 
          borderBottom: `1px solid ${colors.border}`, 
          background: colors.bgCard,
          position: "sticky",
          top: "calc(env(safe-area-inset-top, 16px) + 76px)",
          zIndex: 99,
        }}
      >
        {(
          [
            ["log", "Journal"],
            ["new", isEditing ? "Close Trade" : "+ New"],
            ["weekly", "Stats"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => {
              if (key !== "new") cancelEdit();
              setView(key);
            }}
            style={{
              flex: 1,
              padding: "16px 0",
              minHeight: 52,
              background: view === key ? colors.bgDark : "transparent",
              border: "none",
              borderBottom: view === key ? `3px solid ${key === "new" && isEditing ? colors.pending : colors.accent}` : "3px solid transparent",
              color: view === key ? (key === "new" && isEditing ? colors.pending : colors.accentLight) : colors.textSecondary,
              fontSize: 13,
              letterSpacing: 1,
              textTransform: "uppercase",
              cursor: "pointer",
              transition: "all 0.2s",
              fontWeight: 600,
              WebkitTapHighlightColor: "transparent",
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div style={{ padding: "20px 16px 100px", maxWidth: 680, margin: "0 auto" }}>
        {/* NEW TRADE FORM */}
        {view === "new" && (
          <div>
            {isEditing ? (
              <>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
                  <div
                    style={{
                      fontSize: 12,
                      color: colors.pending,
                      letterSpacing: 2,
                      textTransform: "uppercase",
                      fontWeight: 600,
                    }}
                  >
                    Close Trade
                  </div>
                  <button
                    onClick={cancelEdit}
                    style={{
                      padding: "10px 16px",
                      minHeight: 44,
                      background: "transparent",
                      border: `1px solid ${colors.border}`,
                      borderRadius: 8,
                      color: colors.textSecondary,
                      fontSize: 13,
                      cursor: "pointer",
                      fontWeight: 500,
                      WebkitTapHighlightColor: "transparent",
                    }}
                  >
                    Cancel
                  </button>
                </div>

                {/* Show pre-trade info as read-only */}
                <div
                  style={{
                    background: colors.bgCard,
                    border: `1px solid ${colors.border}`,
                    borderRadius: 12,
                    padding: "16px",
                    marginBottom: 24,
                  }}
                >
                  <div style={{ fontSize: 10, color: colors.textMuted, letterSpacing: 2, textTransform: "uppercase", marginBottom: 12, fontWeight: 600 }}>
                    Pre-Trade Info
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div>
                      <span style={{ color: colors.textMuted, fontSize: 11 }}>Date: </span>
                      <span style={{ color: colors.textPrimary, fontSize: 14, fontWeight: 600 }}>{form.date}</span>
                    </div>
                    <div>
                      <span style={{ color: colors.textMuted, fontSize: 11 }}>Pair: </span>
                      <span style={{ color: colors.textPrimary, fontSize: 14, fontWeight: 600 }}>{form.pair}</span>
                    </div>
                    <div>
                      <span style={{ color: colors.textMuted, fontSize: 11 }}>Session: </span>
                      <span style={{ color: colors.textPrimary, fontSize: 14, fontWeight: 600 }}>{form.session}</span>
                    </div>
                    <div>
                      <span style={{ color: colors.textMuted, fontSize: 11 }}>Checklist: </span>
                      <span style={{ color: form.checklist.every(Boolean) ? colors.success : colors.orange, fontSize: 14, fontWeight: 600 }}>
                        {form.checklist.filter(Boolean).length}/10
                      </span>
                    </div>
                  </div>
                </div>

                {/* Post-trade fields */}
                <div
                  style={{
                    fontSize: 11,
                    color: colors.cyan,
                    letterSpacing: 2,
                    textTransform: "uppercase",
                    marginBottom: 16,
                    fontWeight: 600,
                  }}
                >
                  Post-Trade Results
                </div>

                {/* Outcome - large touch buttons */}
                <div style={{ marginBottom: 20 }}>
                  <Label>Outcome *</Label>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                    {OUTCOMES.map((o) => (
                      <button
                        key={o}
                        onClick={() => setForm({ ...form, outcome: o })}
                        style={{
                          padding: "14px 0",
                          minHeight: 52,
                          border: "2px solid",
                          borderColor:
                            form.outcome === o
                              ? o === "Win"
                                ? colors.success
                                : o === "Loss"
                                  ? colors.danger
                                  : colors.warning
                              : colors.border,
                          borderRadius: 10,
                          background:
                            form.outcome === o
                              ? o === "Win"
                                ? colors.successBg
                                : o === "Loss"
                                  ? colors.dangerBg
                                  : colors.warningBg
                              : "transparent",
                          color:
                            form.outcome === o
                              ? o === "Win"
                                ? colors.success
                                : o === "Loss"
                                  ? colors.danger
                                  : colors.warning
                              : colors.textSecondary,
                          fontSize: 14,
                          cursor: "pointer",
                          fontWeight: 600,
                          transition: "all 0.15s",
                          WebkitTapHighlightColor: "transparent",
                        }}
                      >
                        {o}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Pips and R */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 20 }}>
                  <div>
                    <Label>Pips</Label>
                    <Input
                      type="number"
                      inputMode="decimal"
                      placeholder="e.g. 45"
                      value={form.pips}
                      onChange={(e) => setForm({ ...form, pips: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>R achieved</Label>
                    <Input
                      type="number"
                      inputMode="decimal"
                      step="0.1"
                      placeholder="e.g. 2.5"
                      value={form.r}
                      onChange={(e) => setForm({ ...form, r: e.target.value })}
                    />
                  </div>
                </div>

                {/* FVG + Second Sweep - larger buttons */}
                <div style={{ marginBottom: 20 }}>
                  <Label>FVG violated before delivery?</Label>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    {["Yes", "No"].map((v) => (
                      <button
                        key={v}
                        onClick={() => setForm({ ...form, fvgViolated: v })}
                        style={{
                          padding: "14px 0",
                          minHeight: 52,
                          border: "2px solid",
                          borderColor: form.fvgViolated === v ? colors.accent : colors.border,
                          borderRadius: 10,
                          background: form.fvgViolated === v ? `${colors.accent}15` : "transparent",
                          color: form.fvgViolated === v ? colors.accentLight : colors.textSecondary,
                          fontSize: 14,
                          cursor: "pointer",
                          fontWeight: 600,
                          transition: "all 0.15s",
                          WebkitTapHighlightColor: "transparent",
                        }}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ marginBottom: 20 }}>
                  <Label>Second sweep missed?</Label>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    {["Yes", "No"].map((v) => (
                      <button
                        key={v}
                        onClick={() => setForm({ ...form, secondSweepMissed: v })}
                        style={{
                          padding: "14px 0",
                          minHeight: 52,
                          border: "2px solid",
                          borderColor: form.secondSweepMissed === v ? colors.accent : colors.border,
                          borderRadius: 10,
                          background: form.secondSweepMissed === v ? `${colors.accent}15` : "transparent",
                          color: form.secondSweepMissed === v ? colors.accentLight : colors.textSecondary,
                          fontSize: 14,
                          cursor: "pointer",
                          fontWeight: 600,
                          transition: "all 0.15s",
                          WebkitTapHighlightColor: "transparent",
                        }}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Notes */}
                <div style={{ marginBottom: 28 }}>
                  <Label>Notes (optional)</Label>
                  <textarea
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder="What stood out about this trade?"
                    style={{
                      width: "100%",
                      background: colors.bgInput,
                      border: `2px solid ${colors.border}`,
                      borderRadius: 12,
                      color: colors.textPrimary,
                      padding: "14px 16px",
                      fontSize: 16,
                      lineHeight: 1.6,
                      resize: "vertical",
                      minHeight: 100,
                      outline: "none",
                      boxSizing: "border-box",
                      fontFamily: "inherit",
                    }}
                  />
                </div>

                <button
                  onClick={handlePostTradeSubmit}
                  style={{
                    width: "100%",
                    padding: "18px",
                    minHeight: 56,
                    background: saved ? colors.success : `linear-gradient(135deg, ${colors.pending} 0%, #8957e5 100%)`,
                    border: "none",
                    borderRadius: 12,
                    color: "#fff",
                    fontSize: 16,
                    letterSpacing: 1,
                    textTransform: "uppercase",
                    cursor: "pointer",
                    fontWeight: 700,
                    transition: "all 0.3s",
                    boxShadow: saved ? "none" : `0 4px 14px ${colors.pending}40`,
                    WebkitTapHighlightColor: "transparent",
                  }}
                >
                  {saved ? "Trade Closed" : "Close Trade"}
                </button>
              </>
            ) : (
              <>
                <div
                  style={{
                    fontSize: 12,
                    color: colors.cyan,
                    letterSpacing: 2,
                    textTransform: "uppercase",
                    marginBottom: 6,
                    fontWeight: 600,
                  }}
                >
                  Pre-Trade Entry
                </div>
                <div style={{ fontSize: 13, color: colors.textMuted, marginBottom: 24, lineHeight: 1.5 }}>
                  Fill this in before you enter. Come back after close to log results.
                </div>

                {/* Date / Pair / Session - stacked on mobile */}
                <div style={{ display: "flex", flexDirection: "column", gap: 16, marginBottom: 24 }}>
                  <div>
                    <Label>Date *</Label>
                    <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div>
                      <Label>Pair *</Label>
                      <Select
                        value={form.pair}
                        onChange={(e) => setForm({ ...form, pair: e.target.value })}
                        options={PAIRS}
                        placeholder="Select"
                      />
                    </div>
                    <div>
                      <Label>Session *</Label>
                      <Select
                        value={form.session}
                        onChange={(e) => setForm({ ...form, session: e.target.value })}
                        options={SESSIONS}
                        placeholder="Select"
                      />
                    </div>
                  </div>
                </div>

                {/* Checklist - larger touch targets */}
                <div style={{ marginBottom: 28 }}>
                  <Label>Entry Checklist</Label>
                  <div
                    style={{
                      background: colors.bgCard,
                      border: `1px solid ${colors.border}`,
                      borderRadius: 12,
                      overflow: "hidden",
                    }}
                  >
                    {CHECKLIST_STEPS.map((step, i) => (
                      <div
                        key={i}
                        onClick={() => {
                          const c = [...form.checklist];
                          c[i] = !c[i];
                          setForm({ ...form, checklist: c });
                        }}
                        style={{
                          display: "flex",
                          alignItems: "flex-start",
                          gap: 14,
                          padding: "16px",
                          minHeight: 60,
                          borderBottom: i < 9 ? `1px solid ${colors.borderLight}` : "none",
                          cursor: "pointer",
                          background: form.checklist[i] ? colors.successBg : "transparent",
                          transition: "background 0.15s",
                          WebkitTapHighlightColor: "transparent",
                        }}
                      >
                        <div
                          style={{
                            width: 26,
                            height: 26,
                            borderRadius: 6,
                            border: form.checklist[i] ? "none" : `2px solid ${colors.textMuted}`,
                            background: form.checklist[i] ? colors.success : "transparent",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                            transition: "all 0.15s",
                          }}
                        >
                          {form.checklist[i] && <span style={{ color: "#fff", fontSize: 14, fontWeight: 700 }}>&#10003;</span>}
                        </div>
                        <div
                          style={{
                            fontSize: 14,
                            color: form.checklist[i] ? colors.success : colors.textSecondary,
                            lineHeight: 1.5,
                            fontWeight: form.checklist[i] ? 500 : 400,
                            paddingTop: 2,
                          }}
                        >
                          <span
                            style={{
                              color: form.checklist[i] ? colors.success : colors.textMuted,
                              marginRight: 8,
                              fontSize: 12,
                              fontWeight: 700,
                            }}
                          >
                            {i + 1}.
                          </span>
                          {step}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div
                    style={{
                      marginTop: 12,
                      fontSize: 14,
                      color: form.checklist.every(Boolean) ? colors.success : colors.orange,
                      fontWeight: 600,
                    }}
                  >
                    {form.checklist.filter(Boolean).length}/10 steps confirmed
                    {form.checklist.every(Boolean) && " - Full setup"}
                  </div>
                </div>

                <button
                  onClick={handlePreTradeSubmit}
                  style={{
                    width: "100%",
                    padding: "18px",
                    minHeight: 56,
                    background: saved ? colors.success : `linear-gradient(135deg, ${colors.accent} 0%, ${colors.accentDark} 100%)`,
                    border: "none",
                    borderRadius: 12,
                    color: "#fff",
                    fontSize: 16,
                    letterSpacing: 1,
                    textTransform: "uppercase",
                    cursor: "pointer",
                    fontWeight: 700,
                    transition: "all 0.3s",
                    boxShadow: saved ? "none" : `0 4px 14px ${colors.accent}40`,
                    WebkitTapHighlightColor: "transparent",
                  }}
                >
                  {saved ? "Saved" : "Log Pre-Trade"}
                </button>
              </>
            )}
          </div>
        )}

        {/* JOURNAL LOG */}
        {view === "log" && (
          <div>
            {/* Pending Trades Section */}
            {pendingTrades.length > 0 && (
              <>
                <div
                  style={{
                    fontSize: 12,
                    color: colors.pending,
                    letterSpacing: 2,
                    textTransform: "uppercase",
                    marginBottom: 14,
                    fontWeight: 600,
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <span 
                    style={{ 
                      width: 8, 
                      height: 8, 
                      borderRadius: "50%", 
                      background: colors.pending,
                    }} 
                  />
                  Pending Trades
                </div>
                {pendingTrades.map((t) => {
                  const allFollowed = t.checklist.every(Boolean);
                  return (
                    <div
                      key={t.id}
                      style={{
                        background: colors.pendingBg,
                        border: `1px solid ${colors.pending}40`,
                        borderRadius: 14,
                        marginBottom: 12,
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          padding: "16px",
                          gap: 12,
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 12, flex: 1, minWidth: 0 }}>
                          <div
                            style={{
                              width: 10,
                              height: 10,
                              borderRadius: "50%",
                              background: colors.pending,
                              boxShadow: `0 0 8px ${colors.pending}60`,
                              flexShrink: 0,
                            }}
                          />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: 16, color: colors.textPrimary, fontWeight: 600 }}>
                              {t.pair}
                            </div>
                            <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 2 }}>
                              {t.session} - {t.date}
                            </div>
                          </div>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
                          <div
                            style={{
                              fontSize: 11,
                              color: allFollowed ? colors.success : colors.orange,
                              fontWeight: 500,
                            }}
                          >
                            {t.checklist.filter(Boolean).length}/10
                          </div>
                          <button
                            onClick={() => startPostTradeEdit(t)}
                            style={{
                              padding: "12px 16px",
                              minHeight: 44,
                              background: colors.pending,
                              border: "none",
                              borderRadius: 8,
                              color: "#fff",
                              fontSize: 13,
                              cursor: "pointer",
                              fontWeight: 600,
                              WebkitTapHighlightColor: "transparent",
                            }}
                          >
                            Close
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div style={{ height: 20 }} />
              </>
            )}

            {/* Completed Trades Section */}
            <div
              style={{
                fontSize: 12,
                color: colors.cyan,
                letterSpacing: 2,
                textTransform: "uppercase",
                marginBottom: 14,
                fontWeight: 600,
              }}
            >
              Completed Trades
            </div>
            {completedTrades.length === 0 && (
              <div style={{ textAlign: "center", color: colors.textMuted, padding: "50px 20px", fontSize: 14 }}>
                No completed trades yet.
                <br />
                <span style={{ fontSize: 13, color: colors.textSecondary }}>{"Log a pre-trade entry and close it after."}</span>
              </div>
            )}
            {completedTrades.map((t) => {
              const allFollowed = t.checklist.every(Boolean);
              const isExpanded = expandedTrade === t.id;
              return (
                <div
                  key={t.id}
                  style={{
                    background: colors.bgCard,
                    border: `1px solid ${colors.border}`,
                    borderRadius: 14,
                    marginBottom: 12,
                    overflow: "hidden",
                    transition: "border-color 0.2s",
                  }}
                >
                  <div
                    onClick={() => setExpandedTrade(isExpanded ? null : t.id)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "16px",
                      cursor: "pointer",
                      minHeight: 72,
                      WebkitTapHighlightColor: "transparent",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: "50%",
                          background:
                            t.outcome === "Win" ? colors.success : t.outcome === "Loss" ? colors.danger : colors.warning,
                          boxShadow: `0 0 8px ${t.outcome === "Win" ? colors.success : t.outcome === "Loss" ? colors.danger : colors.warning}60`,
                        }}
                      />
                      <div>
                        <div style={{ fontSize: 16, color: colors.textPrimary, fontWeight: 600 }}>
                          {t.pair}
                        </div>
                        <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 2 }}>
                          {t.session} - {t.date}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div style={{ textAlign: "right" }}>
                        <div
                          style={{
                            fontSize: 15,
                            fontWeight: 700,
                            color:
                              t.outcome === "Win"
                                ? colors.success
                                : t.outcome === "Loss"
                                  ? colors.danger
                                  : colors.warning,
                          }}
                        >
                          {t.outcome} {t.r ? `${t.r}R` : ""}
                        </div>
                        <div
                          style={{
                            fontSize: 11,
                            color: allFollowed ? colors.success : colors.orange,
                            marginTop: 2,
                            fontWeight: 500,
                          }}
                        >
                          {allFollowed ? "Rules OK" : `${t.checklist.filter(Boolean).length}/10`}
                        </div>
                      </div>
                      <div style={{ color: colors.textMuted, fontSize: 12, padding: "8px" }}>{isExpanded ? "▲" : "▼"}</div>
                    </div>
                  </div>
                  {isExpanded && (
                    <div style={{ borderTop: `1px solid ${colors.borderLight}`, padding: "16px" }}>
                      <div
                        style={{
                          fontSize: 10,
                          color: colors.cyan,
                          marginBottom: 14,
                          letterSpacing: 2,
                          textTransform: "uppercase",
                          fontWeight: 600,
                        }}
                      >
                        Checklist
                      </div>
                      {CHECKLIST_STEPS.map((step, i) => (
                        <div key={i} style={{ display: "flex", gap: 10, marginBottom: 10, alignItems: "flex-start" }}>
                          <span
                            style={{
                              color: t.checklist[i] ? colors.success : colors.danger,
                              fontSize: 14,
                              flexShrink: 0,
                              marginTop: 1,
                              fontWeight: 700,
                            }}
                          >
                            {t.checklist[i] ? "✓" : "✗"}
                          </span>
                          <span
                            style={{
                              fontSize: 13,
                              color: t.checklist[i] ? colors.textSecondary : colors.textMuted,
                              lineHeight: 1.5,
                            }}
                          >
                            {step}
                          </span>
                        </div>
                      ))}
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 18 }}>
                        {t.pips && <Stat label="Pips" value={t.pips} />}
                        {t.fvgViolated && <Stat label="FVG Violated" value={t.fvgViolated} />}
                        {t.secondSweepMissed && <Stat label="2nd Sweep Missed" value={t.secondSweepMissed} />}
                      </div>
                      {t.notes && (
                        <div
                          style={{
                            marginTop: 14,
                            fontSize: 14,
                            color: colors.textSecondary,
                            fontStyle: "italic",
                            lineHeight: 1.6,
                            padding: "14px 16px",
                            background: colors.bgDark,
                            borderRadius: 10,
                            borderLeft: `3px solid ${colors.accent}`,
                          }}
                        >
                          {`"${t.notes}"`}
                        </div>
                      )}
                      <button
                        onClick={() => deleteTrade(t.id)}
                        style={{
                          marginTop: 18,
                          padding: "14px 20px",
                          minHeight: 48,
                          background: "transparent",
                          border: `2px solid ${colors.dangerBorder}`,
                          borderRadius: 10,
                          color: colors.danger,
                          fontSize: 14,
                          cursor: "pointer",
                          letterSpacing: 0.5,
                          fontWeight: 600,
                          transition: "all 0.15s",
                          WebkitTapHighlightColor: "transparent",
                        }}
                      >
                        Delete trade
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* WEEKLY STATS */}
        {view === "weekly" && (
          <div>
            <div
              style={{
                fontSize: 12,
                color: colors.cyan,
                letterSpacing: 2,
                textTransform: "uppercase",
                marginBottom: 20,
                fontWeight: 600,
              }}
            >
              Weekly Stats
            </div>
            {weekKeys.length === 0 && (
              <div style={{ textAlign: "center", color: colors.textMuted, padding: "50px 20px", fontSize: 14 }}>
                No completed trades yet. Stats will appear here once you close some trades.
              </div>
            )}
            {weekKeys.map((key) => {
              const s = weekStats(weeks[key]);
              return (
                <div
                  key={key}
                  style={{
                    background: colors.bgCard,
                    border: `1px solid ${colors.border}`,
                    borderRadius: 14,
                    marginBottom: 16,
                    padding: "20px",
                  }}
                >
                  <div
                    style={{
                      fontSize: 14,
                      color: colors.accentLight,
                      letterSpacing: 1,
                      textTransform: "uppercase",
                      marginBottom: 16,
                      fontWeight: 700,
                    }}
                  >
                    Week of {key}
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 16 }}>
                    <Stat label="Trades" value={s.total} />
                    <Stat label="Wins" value={s.wins} color={colors.success} />
                    <Stat label="Losses" value={s.losses} color={colors.danger} />
                  </div>
                  <div
                    style={{
                      background: colors.bgDark,
                      borderRadius: 12,
                      padding: "16px",
                      border: `1px solid ${colors.borderLight}`,
                    }}
                  >
                    <div
                      style={{
                        fontSize: 10,
                        color: colors.cyan,
                        letterSpacing: 2,
                        textTransform: "uppercase",
                        marginBottom: 14,
                        fontWeight: 600,
                      }}
                    >
                      Win Rate Split
                    </div>
                    <WinRateRow label="Overall" value={s.winRateAll} count={s.total} />
                    <WinRateRow label="Rules followed" value={s.winRateFollowed} count={s.followedCount} color={colors.success} />
                    <WinRateRow
                      label="Rules broken"
                      value={s.winRateNotFollowed}
                      count={s.notFollowedCount}
                      color={colors.danger}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        fontSize: 11,
        color: colors.textSecondary,
        letterSpacing: 2,
        textTransform: "uppercase",
        marginBottom: 8,
        fontWeight: 600,
      }}
    >
      {children}
    </div>
  );
}

function Input({ ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      style={{
        width: "100%",
        background: colors.bgInput,
        border: `2px solid ${colors.border}`,
        borderRadius: 10,
        color: colors.textPrimary,
        padding: "14px 16px",
        fontSize: 16,
        outline: "none",
        boxSizing: "border-box",
        fontFamily: "inherit",
        transition: "border-color 0.15s",
        minHeight: 52,
      }}
    />
  );
}

function Select({
  value,
  onChange,
  options,
  placeholder,
}: {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  options: string[];
  placeholder: string;
}) {
  return (
    <select
      value={value}
      onChange={onChange}
      style={{
        width: "100%",
        background: colors.bgInput,
        border: `2px solid ${colors.border}`,
        borderRadius: 10,
        color: value ? colors.textPrimary : colors.textMuted,
        padding: "14px 16px",
        fontSize: 16,
        outline: "none",
        boxSizing: "border-box",
        fontFamily: "inherit",
        cursor: "pointer",
        transition: "border-color 0.15s",
        minHeight: 52,
      }}
    >
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}

function Stat({ label, value, color }: { label: string; value: string | number; color?: string }) {
  return (
    <div style={{ background: colors.bgDark, borderRadius: 10, padding: "12px 14px", border: `1px solid ${colors.borderLight}` }}>
      <div
        style={{
          fontSize: 9,
          color: colors.textMuted,
          letterSpacing: 1.5,
          textTransform: "uppercase",
          marginBottom: 6,
          fontWeight: 600,
        }}
      >
        {label}
      </div>
      <div style={{ fontSize: 18, color: color || colors.textPrimary, fontWeight: 700 }}>{value}</div>
    </div>
  );
}

function WinRateRow({
  label,
  value,
  count,
  color,
}: {
  label: string;
  value: number | null;
  count: number;
  color?: string;
}) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
      <div style={{ fontSize: 14, color: color || colors.textSecondary, fontWeight: 500 }}>
        {label} <span style={{ color: colors.textMuted }}>({count})</span>
      </div>
      <div style={{ fontSize: 16, color: color || colors.textPrimary, fontWeight: 700 }}>{value !== null ? `${value}%` : "—"}</div>
    </div>
  );
}
