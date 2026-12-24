import React from "react";

const COLORS = {
  border: "var(--border)",
  black: "var(--text)",
  muted: "var(--muted)",
  green: "#16a34a",
  red: "#dc2626",
};

const money = value => Number(value || 0).toFixed(2).replace(".", ",") + " €";
const dateOf = expense => expense.createdAt && typeof expense.createdAt.toDate === "function"
  ? expense.createdAt.toDate()
  : expense.createdAt ? new Date(expense.createdAt) : null;
const keyOf = date => date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0");

export default function DashboardOverview({ expenses, group, catInfo, onSelectExpense, onShowExpenses }) {
  const now = new Date();
  const currentKey = keyOf(now);
  const previousDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const previousKey = keyOf(previousDate);
  const monthTotals = {};
  const categories = {};
  const payers = {};

  expenses.forEach(expense => {
    const date = dateOf(expense);
    if (!date || Number.isNaN(date.getTime())) return;
    const key = keyOf(date);
    const amount = Number(expense.amount) || 0;
    monthTotals[key] = (monthTotals[key] || 0) + amount;
    if (key === currentKey) {
      categories[expense.cat] = (categories[expense.cat] || 0) + amount;
      const name = expense.paidByName || (group.memberNames && group.memberNames[expense.paidBy]) || "Desconocido";
      payers[name] = (payers[name] || 0) + amount;
    }
  });

  const currentTotal = monthTotals[currentKey] || 0;
  const previousTotal = monthTotals[previousKey] || 0;
  const difference = currentTotal - previousTotal;
  const differencePct = previousTotal > 0 ? difference / previousTotal * 100 : null;
  const categoryRows = Object.entries(categories).sort((a, b) => b[1] - a[1]);
  const payerRows = Object.entries(payers).sort((a, b) => b[1] - a[1]);
  const trend = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
    const key = keyOf(date);
    return {
      key,
      label: date.toLocaleDateString("es-ES", { month: "short" }).replace(".", ""),
      total: monthTotals[key] || 0,
    };
  });
  const trendMax = Math.max(1, ...trend.map(month => month.total));
  const recent = expenses
    .filter(expense => {
      const date = dateOf(expense);
      return date && !Number.isNaN(date.getTime());
    })
    .slice()
    .sort((a, b) => dateOf(b) - dateOf(a))
    .slice(0, 5);
  const monthName = now.toLocaleDateString("es-ES", { month: "long", year: "numeric" });

  const card = { background: "var(--surface)", border: "1px solid " + COLORS.border, borderRadius: "14px", padding: "16px 18px", marginBottom: "10px" };
  const heading = { fontWeight: 700, fontSize: "15px", marginBottom: "14px" };
  const label = { color: COLORS.muted, fontSize: "11px", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.7px", marginBottom: "7px" };
  const track = { height: "6px", borderRadius: "10px", background: COLORS.border, overflow: "hidden" };

  return (
    <div>
      <div style={{ color: COLORS.muted, fontSize: "12px", textTransform: "capitalize", margin: "0 0 10px 2px" }}>{monthName}</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "10px", marginBottom: "10px" }}>
        <div style={{ ...card, marginBottom: 0 }}>
          <div style={label}>Gastado este mes</div>
          <div style={{ fontSize: "22px", fontWeight: 700 }}>{money(currentTotal)}</div>
          <div style={{ color: COLORS.muted, fontSize: "11px", marginTop: "5px" }}>Gasto compartido</div>
        </div>
        <div style={{ ...card, marginBottom: 0 }}>
          <div style={label}>Mes anterior</div>
          <div style={{ fontSize: "22px", fontWeight: 700 }}>{money(previousTotal)}</div>
          <div style={{ color: COLORS.muted, fontSize: "11px", marginTop: "5px" }}>{previousDate.toLocaleDateString("es-ES", { month: "long" })}</div>
        </div>
      </div>

      <div style={card}>
        <div style={heading}>Comparativa mensual</div>
        {previousTotal === 0 ? (
          <div style={{ color: COLORS.muted, fontSize: "13px" }}>Aún no hay gastos registrados el mes anterior para comparar.</div>
        ) : (
          <div>
            <div style={{ fontSize: "24px", fontWeight: 700, color: difference > 0 ? COLORS.red : difference < 0 ? COLORS.green : COLORS.black }}>
              {difference > 0 ? "+" : ""}{money(difference)}
            </div>
            <div style={{ color: COLORS.muted, fontSize: "12px", marginTop: "4px" }}>
              {Math.abs(differencePct).toFixed(1).replace(".", ",")}% {difference > 0 ? "más" : difference < 0 ? "menos" : "igual"} que el mes anterior
            </div>
          </div>
        )}
      </div>

      <div style={card}>
        <div style={heading}>Gasto por persona</div>
        {payerRows.length === 0 ? <div style={{ color: COLORS.muted, fontSize: "13px" }}>Todavía no hay gastos este mes.</div> :
          payerRows.map(([name, total]) => {
            const percent = currentTotal > 0 ? total / currentTotal * 100 : 0;
            return (
              <div key={name} style={{ marginBottom: "13px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "6px" }}>
                  <span style={{ fontWeight: 600 }}>{name}</span><strong>{money(total)}</strong>
                </div>
                <div style={track}><div style={{ height: "100%", width: percent + "%", background: COLORS.black, borderRadius: "10px" }} /></div>
              </div>
            );
          })}
        <div style={{ color: COLORS.muted, fontSize: "11px", marginTop: "2px" }}>Importe que ha pagado cada persona.</div>
      </div>

      <div style={card}>
        <div style={heading}>Gastos por categoría</div>
        {categoryRows.length === 0 ? <div style={{ color: COLORS.muted, fontSize: "13px" }}>Todavía no hay gastos este mes.</div> :
          categoryRows.map(([id, total]) => {
            const category = catInfo(id);
            const percent = currentTotal > 0 ? total / currentTotal * 100 : 0;
            return (
              <div key={id} style={{ marginBottom: "13px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "6px" }}>
                  <span>{category.icon} {category.label}</span><strong>{money(total)}</strong>
                </div>
                <div style={track}><div style={{ height: "100%", width: percent + "%", background: COLORS.black, borderRadius: "10px" }} /></div>
              </div>
            );
          })}
      </div>

      <div style={card}>
        <div style={heading}>Evolución de gastos</div>
        <div style={{ color: COLORS.muted, fontSize: "12px", marginTop: "-9px", marginBottom: "15px" }}>Últimos seis meses</div>
        <div style={{ height: "125px", display: "grid", gridTemplateColumns: "repeat(6, minmax(0, 1fr))", gap: "8px", alignItems: "end" }}>
          {trend.map(month => (
            <div key={month.key} style={{ height: "100%", display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", gap: "7px" }}>
              <div style={{ height: "94px", width: "100%", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
                <div title={money(month.total)} style={{ width: "min(26px, 100%)", height: (month.total > 0 ? Math.max(5, month.total / trendMax * 94) : 3) + "px", borderRadius: "6px 6px 2px 2px", background: month.key === currentKey ? COLORS.black : "var(--chart-muted)" }} />
              </div>
              <span style={{ color: COLORS.muted, fontSize: "10px", textTransform: "capitalize" }}>{month.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={card}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
          <div style={heading}>Últimos movimientos</div>
          <button onClick={onShowExpenses} style={{ border: "1px solid " + COLORS.border, background: "transparent", borderRadius: "8px", padding: "6px 10px", fontSize: "12px", fontWeight: 600, cursor: "pointer" }}>Ver todos</button>
        </div>
        {recent.length === 0 ? <div style={{ color: COLORS.muted, fontSize: "13px" }}>Todavía no hay movimientos.</div> :
          recent.map(expense => {
            const category = catInfo(expense.cat);
            const date = dateOf(expense);
            return (
              <div key={expense.id} onClick={() => onSelectExpense(expense)} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "10px 0", borderTop: "1px solid " + COLORS.border, cursor: "pointer" }}>
                <span style={{ fontSize: "19px" }}>{category.icon}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: "13px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{expense.desc}</div>
                  <div style={{ color: COLORS.muted, fontSize: "11px", marginTop: "2px" }}>{expense.paidByName} · {date.toLocaleDateString("es-ES", { day: "numeric", month: "short" })}</div>
                </div>
                <div style={{ fontWeight: 700, fontSize: "13px", whiteSpace: "nowrap" }}>{money(expense.amount)}</div>
              </div>
            );
          })}
      </div>
    </div>
  );
}
