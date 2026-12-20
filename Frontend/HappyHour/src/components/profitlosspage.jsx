import React, { useState, useEffect, useMemo } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Trash2,
  Printer,
  Download,
  Filter,
  RotateCcw,
  IndianRupee,
  BarChart3,
  Receipt,
  Wallet,
} from 'lucide-react';

export default function ProfitLossPage({ sales = [], apiBase, accessPassword }) {
  const RAW_API = (
    apiBase ||
    import.meta.env.VITE_API_URL ||
    'https://happy-hour-backend-tzhy.onrender.com/api'
  ).replace(/\/+$/, '');
  const API_BASE = RAW_API.endsWith('/api') ? RAW_API : `${RAW_API}/api`;

  // இந்திய நேரப்படி (IST) இன்றைய தேதி YYYY-MM-DD
  const todayISO = new Date().toLocaleDateString('en-CA', {
    timeZone: 'Asia/Kolkata',
  });
  const currentMonthISO = todayISO.slice(0, 7);

  const [filterMode, setFilterMode] = useState('today');
  const [selectedMonth, setSelectedMonth] = useState(currentMonthISO);
  const [fromDate, setFromDate] = useState(todayISO);
  const [toDate, setToDate] = useState(todayISO);

  const [expenses, setExpenses] = useState([]);
  const [hoveredPt, setHoveredPt] = useState(null);

  const normalizeDate = (dateStr) => {
    if (!dateStr) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
    const parsed = new Date(dateStr);
    if (!isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    }
    return dateStr;
  };

  useEffect(() => {
    const fetchExpenses = async () => {
      try {
        const headers = accessPassword
          ? { 'x-access-password': accessPassword }
          : {};
        const res = await fetch(`${API_BASE}/expenses`, { headers });
        if (res.ok) {
          const data = await res.json();
          const formatted = data.map((e) => ({
            ...e,
            id: e._id || e.id,
          }));
          setExpenses(formatted);
          localStorage.setItem(
            'happyHourExpensesCache',
            JSON.stringify(formatted)
          );
          return;
        }
      } catch (err) {
        console.error('Expense fetch fallback to local cache:', err);
      }
      const cached = localStorage.getItem('happyHourExpensesCache');
      if (cached) {
        try {
          setExpenses(JSON.parse(cached));
        } catch {
          setExpenses([]);
        }
      }
    };

    fetchExpenses();
  }, [API_BASE, accessPassword]);

  const handleDeleteExpense = async (id) => {
    if (!window.confirm('இந்த செலவு பதிவை நீக்க வேண்டுமா?')) return;

    try {
      const headers = accessPassword
        ? { 'x-access-password': accessPassword }
        : {};
      await fetch(`${API_BASE}/expenses/${id}`, {
        method: 'DELETE',
        headers,
      });
    } catch (err) {
      console.error('Delete expense error:', err);
    }

    const updated = expenses.filter((item) => item.id !== id);
    setExpenses(updated);
    localStorage.setItem('happyHourExpensesCache', JSON.stringify(updated));
  };

  const matchesFilter = (rawDate) => {
    const iso = normalizeDate(rawDate);
    if (filterMode === 'today') return iso === todayISO;
    if (filterMode === 'month') return iso.startsWith(selectedMonth);
    if (filterMode === 'dateRange') {
      if (fromDate && iso < fromDate) return false;
      if (toDate && iso > toDate) return false;
      return true;
    }
    return true;
  };

  const filteredSales = useMemo(
    () => sales.filter((s) => matchesFilter(s.isoDate || s.date)),
    [sales, filterMode, todayISO, selectedMonth, fromDate, toDate]
  );

  const filteredExpenses = useMemo(
    () => expenses.filter((e) => matchesFilter(e.isoDate || e.date)),
    [expenses, filterMode, todayISO, selectedMonth, fromDate, toDate]
  );

  const todayStats = useMemo(() => {
    const inc = sales
      .filter((s) => normalizeDate(s.isoDate || s.date) === todayISO)
      .reduce((sum, s) => sum + (Number(s.total) || 0), 0);
    const exp = expenses
      .filter((e) => normalizeDate(e.isoDate || e.date) === todayISO)
      .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    return { income: inc, expense: exp, net: inc - exp };
  }, [sales, expenses, todayISO]);

  const monthStats = useMemo(() => {
    const targetMonth = filterMode === 'month' ? selectedMonth : currentMonthISO;
    const inc = sales
      .filter((s) => normalizeDate(s.isoDate || s.date).startsWith(targetMonth))
      .reduce((sum, s) => sum + (Number(s.total) || 0), 0);
    const exp = expenses
      .filter((e) => normalizeDate(e.isoDate || e.date).startsWith(targetMonth))
      .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    return { month: targetMonth, income: inc, expense: exp, net: inc - exp };
  }, [sales, expenses, filterMode, selectedMonth, currentMonthISO]);

  const totalIncome = filteredSales.reduce(
    (sum, s) => sum + (Number(s.total) || 0),
    0
  );
  const totalExpense = filteredExpenses.reduce(
    (sum, e) => sum + (Number(e.amount) || 0),
    0
  );
  const netProfitLoss = totalIncome - totalExpense;
  const isProfit = netProfitLoss >= 0;

  const chartSeries = useMemo(() => {
    const map = {};
    filteredSales.forEach((s) => {
      const iso = normalizeDate(s.isoDate || s.date);
      if (!iso) return;
      if (!map[iso]) map[iso] = { income: 0, expense: 0 };
      map[iso].income += Number(s.total) || 0;
    });

    filteredExpenses.forEach((e) => {
      const iso = normalizeDate(e.isoDate || e.date);
      if (!iso) return;
      if (!map[iso]) map[iso] = { income: 0, expense: 0 };
      map[iso].expense += Number(e.amount) || 0;
    });

    return Object.keys(map)
      .sort()
      .map((d) => ({
        date: d,
        shortDate: d.slice(5),
        income: map[d].income,
        expense: map[d].expense,
        net: map[d].income - map[d].expense,
      }));
  }, [filteredSales, filteredExpenses]);

  const chartGeometry = useMemo(() => {
    if (chartSeries.length === 0) return null;
    const width = 760;
    const height = 225;
    const padX = 46;
    const padTop = 30;
    const padBottom = 30;

    const maxVal = Math.max(
      ...chartSeries.map((c) => Math.max(c.income, c.expense)),
      100
    );
    const plotW = width - padX * 2;
    const plotH = height - padTop - padBottom;

    const points = chartSeries.map((item, idx) => {
      const x =
        chartSeries.length === 1
          ? width / 2
          : padX + (idx / (chartSeries.length - 1)) * plotW;
      const yIncome = padTop + plotH - (item.income / maxVal) * plotH;
      const yExpense = padTop + plotH - (item.expense / maxVal) * plotH;
      return { ...item, x, yIncome, yExpense };
    });

    const incomeLine = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.yIncome.toFixed(1)}`)
      .join(' ');

    const expenseLine = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.yExpense.toFixed(1)}`)
      .join(' ');

    const incomeArea =
      points.length === 1
        ? `M ${points[0].x - 30} ${padTop + plotH} L ${points[0].x - 30} ${points[0].yIncome} L ${points[0].x + 30} ${points[0].yIncome} L ${points[0].x + 30} ${padTop + plotH} Z`
        : `${incomeLine} L ${points[points.length - 1].x.toFixed(1)} ${(
          padTop + plotH
        ).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`;

    return {
      width,
      height,
      padX,
      padTop,
      padBottom,
      maxVal,
      points,
      incomeLine,
      expenseLine,
      incomeArea,
    };
  }, [chartSeries]);

  const getActiveFilterLabel = () => {
    if (filterMode === 'today') return `Today (${todayISO})`;
    if (filterMode === 'month') return `Month: ${selectedMonth}`;
    if (filterMode === 'dateRange') return `${fromDate} to ${toDate}`;
    return 'All Time Statement';
  };

  const handleExportPnLExcel = () => {
    const headers = ['Date', 'Expense Item', 'Qty', 'Expense Amount (INR)'];
    const rows = filteredExpenses.map((e) => [
      `"${e.isoDate || ''}"`,
      `"${(e.item || '').replace(/"/g, '""')}"`,
      `"${e.qty || '-'}"`,
      Number(e.amount || 0).toFixed(2),
    ]);

    const summaryRows = [
      [],
      ['SUMMARY', getActiveFilterLabel(), '', ''],
      ['Total Sales Income', '', '', totalIncome.toFixed(2)],
      ['Total Expenses', '', '', totalExpense.toFixed(2)],
      [isProfit ? 'NET PROFIT' : 'NET LOSS', '', '', netProfitLoss.toFixed(2)],
    ];

    const csvString =
      '\uFEFF' +
      [
        headers.join(','),
        ...rows.map((r) => r.join(',')),
        ...summaryRows.map((r) => r.join(',')),
      ].join('\n');

    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const safeLabel = getActiveFilterLabel().replace(/[^a-zA-Z0-9_-]/g, '_');
    link.setAttribute('download', `Happy_Hour_ProfitLoss_${safeLabel}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const pnlAnimKey = `${filterMode}-${selectedMonth}-${fromDate}-${toDate}-${chartSeries.length}-${totalExpense}`;

  return (
    <main
      className="main-container medium-container"
      style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}
    >
      {/* DASHBOARD HEADER & FILTER BAR */}
      <section className="card filter-panel" style={{ marginBottom: 0 }}>
        <div className="filter-top-row">
          <div className="filter-title-box">
            <Filter size={18} className="indigo-icon" />
            <div>
              <h2 className="card-heading">Owner Profit &amp; Loss Dashboard</h2>
              <p className="muted-text">
                Showing: <strong>{getActiveFilterLabel()}</strong> · Daily expenses are logged from Counter Billing
              </p>
            </div>
          </div>

          <div className="preset-btn-group">
            {[
              { id: 'today', label: 'Today' },
              { id: 'month', label: 'By Month' },
              { id: 'dateRange', label: 'Date Range' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setFilterMode(tab.id);
                  setHoveredPt(null);
                }}
                className={`filter-pill-btn ${filterMode === tab.id ? 'active' : ''
                  }`}
              >
                {tab.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setFilterMode('all');
                setHoveredPt(null);
              }}
              className={`filter-pill-btn ${filterMode === 'all' ? 'active' : ''
                }`}
            >
              <RotateCcw size={13} />
              All Time
            </button>
          </div>
        </div>

        {filterMode === 'month' && (
          <div className="filter-inputs-bar">
            <div className="filter-input-group">
              <label className="small-label">SELECT MONTH &amp; YEAR</label>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="input-field"
              />
            </div>
          </div>
        )}

        {filterMode === 'dateRange' && (
          <div className="filter-inputs-bar">
            <div className="filter-input-group">
              <label className="small-label">FROM DATE</label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="input-field"
              />
            </div>
            <div className="filter-input-group">
              <label className="small-label">TO DATE</label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="input-field"
              />
            </div>
          </div>
        )}
      </section>

      {/* TODAY & MONTHLY OVERVIEW CARDS */}
      <section className="owner-highlight-grid" style={{ marginBottom: 0 }}>
        <div
          className={`card highlight-card ${todayStats.net >= 0 ? 'emerald-highlight' : 'rose-highlight'
            }`}
          style={{ marginBottom: 0 }}
        >
          <div
            className={`highlight-icon ${todayStats.net >= 0 ? 'emerald-bg' : 'rose-bg'
              }`}
          >
            {todayStats.net >= 0 ? (
              <TrendingUp size={22} />
            ) : (
              <TrendingDown size={22} />
            )}
          </div>
          <div>
            <span className="small-label">
              TODAY&apos;S {todayStats.net >= 0 ? 'PROFIT' : 'LOSS'} ({todayISO})
            </span>
            <p
              className={`highlight-amount ${todayStats.net >= 0 ? 'emerald' : 'rose'
                }`}
            >
              {todayStats.net >= 0 ? '+' : '-'}₹
              {Math.abs(todayStats.net).toFixed(2)}
            </p>
            <p className="muted-text">
              Sales: ₹{todayStats.income.toFixed(0)} · Spent: ₹
              {todayStats.expense.toFixed(0)}
            </p>
          </div>
        </div>

        <div
          className={`card highlight-card ${monthStats.net >= 0 ? 'indigo-highlight' : 'rose-highlight'
            }`}
          style={{ marginBottom: 0 }}
        >
          <div
            className={`highlight-icon ${monthStats.net >= 0 ? 'indigo-bg' : 'rose-bg'
              }`}
          >
            <Wallet size={22} />
          </div>
          <div>
            <span className="small-label">
              MONTHLY {monthStats.net >= 0 ? 'PROFIT' : 'LOSS'} ({monthStats.month})
            </span>
            <p
              className={`highlight-amount ${monthStats.net >= 0 ? 'indigo' : 'rose'
                }`}
            >
              {monthStats.net >= 0 ? '+' : '-'}₹
              {Math.abs(monthStats.net).toFixed(2)}
            </p>
            <p className="muted-text">
              Sales: ₹{monthStats.income.toFixed(0)} · Spent: ₹
              {monthStats.expense.toFixed(0)}
            </p>
          </div>
        </div>
      </section>
      {/* FILTERED PERIOD KPI CARDS */}
      <section className="pnl-summary-grid" style={{ marginBottom: 0 }}>
        <div className="card kpi-card" style={{ marginBottom: 0 }}>
          <div className="kpi-icon-wrap emerald-bg">
            <IndianRupee size={20} />
          </div>
          <div>
            <p className="small-label">PERIOD INCOME ({filteredSales.length} BILLS)</p>
            <p className="kpi-value emerald">₹{totalIncome.toFixed(2)}</p>
          </div>
        </div>

        <div className="card kpi-card" style={{ marginBottom: 0 }}>
          <div className="kpi-icon-wrap rose-bg">
            <Receipt size={20} />
          </div>
          <div>
            <p className="small-label">PERIOD EXPENSES ({filteredExpenses.length})</p>
            <p className="kpi-value rose">₹{totalExpense.toFixed(2)}</p>
          </div>
        </div>

        <div className="card kpi-card" style={{ marginBottom: 0 }}>
          <div
            className={`kpi-icon-wrap ${isProfit ? 'indigo-bg' : 'rose-bg'}`}
          >
            {isProfit ? <TrendingUp size={20} /> : <TrendingDown size={20} />}
          </div>
          <div>
            <p className="small-label">
              {isProfit ? 'NET PROFIT' : 'NET LOSS'}
            </p>
            <p className={`kpi-value ${isProfit ? 'indigo' : 'rose'}`}>
              {isProfit ? '+' : '-'}₹{Math.abs(netProfitLoss).toFixed(2)}
            </p>
          </div>
        </div>
      </section>

      {/* CLEAN DUAL-LINE GRAPH */}
      <section className="card trading-chart-card" style={{ marginBottom: 0 }}>
        <div className="chart-header-row">
          <div className="chart-title-wrap">
            <BarChart3 size={20} className="indigo-icon" />
            <div>
              <h3 className="card-heading">Income vs Expense Trend</h3>
              <p className="muted-text">{getActiveFilterLabel()}</p>
            </div>
          </div>

          <div className="chart-legend-row">
            <span className="legend-item">
              <span className="legend-dot green" /> Income
            </span>
            <span className="legend-item">
              <span className="legend-dot red" /> Expense
            </span>
          </div>
        </div>

        {!chartGeometry ? (
          <div className="empty-chart-box">
            No income or expense entries for {getActiveFilterLabel()}
          </div>
        ) : (
          <div className="trading-svg-wrapper">
            <svg
              key={pnlAnimKey}
              viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
              className="trading-svg"
            >
              <defs>
                <linearGradient id="pnlIncomeGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
                const yPos =
                  chartGeometry.padTop +
                  (chartGeometry.height -
                    chartGeometry.padTop -
                    chartGeometry.padBottom) *
                  ratio;
                const labelVal = Math.round(chartGeometry.maxVal * (1 - ratio));
                return (
                  <g key={idx}>
                    <line
                      x1={chartGeometry.padX}
                      y1={yPos}
                      x2={chartGeometry.width - chartGeometry.padX}
                      y2={yPos}
                      stroke="#e2e8f0"
                      strokeDasharray="4 4"
                      strokeWidth="1"
                    />
                    <text
                      x={chartGeometry.padX - 6}
                      y={yPos + 4}
                      textAnchor="end"
                      fontSize="10"
                      fill="#64748b"
                    >
                      ₹{labelVal}
                    </text>
                  </g>
                );
              })}

              <path
                d={chartGeometry.incomeArea}
                fill="url(#pnlIncomeGrad)"
                className="anim-area-fade"
              />
              <path
                d={chartGeometry.incomeLine}
                fill="none"
                stroke="#059669"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="anim-line-draw"
              />
              <path
                d={chartGeometry.expenseLine}
                fill="none"
                stroke="#e11d48"
                strokeWidth="3"
                strokeDasharray="6 3"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="anim-line-draw-delay"
              />

              {chartGeometry.points.map((pt, i) => {
                const isLast = i === chartGeometry.points.length - 1;
                const delaySec = Math.min(0.2 + i * 0.12, 1.2);
                return (
                  <g
                    key={pt.date}
                    className="anim-point-pop"
                    style={{ animationDelay: `${delaySec}s` }}
                    onMouseEnter={() => setHoveredPt(pt)}
                    onMouseLeave={() => setHoveredPt(null)}
                    onClick={() =>
                      setHoveredPt(hoveredPt?.date === pt.date ? null : pt)
                    }
                  >
                    {isLast && (
                      <circle
                        cx={pt.x}
                        cy={pt.yIncome}
                        r="5"
                        fill="#10b981"
                        className="anim-pulse-ring"
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.yIncome}
                      r="4.5"
                      fill="#ffffff"
                      stroke="#059669"
                      strokeWidth="2.5"
                      className="chart-interactive-point"
                    />
                    <circle
                      cx={pt.x}
                      cy={pt.yExpense}
                      r="4.5"
                      fill="#ffffff"
                      stroke="#e11d48"
                      strokeWidth="2.5"
                      className="chart-interactive-point"
                    />
                    {(chartGeometry.points.length <= 10 ||
                      i % Math.ceil(chartGeometry.points.length / 8) === 0) && (
                        <text
                          x={pt.x}
                          y={chartGeometry.height - 8}
                          textAnchor="middle"
                          fontSize="10"
                          fill="#475569"
                        >
                          {pt.shortDate}
                        </text>
                      )}
                  </g>
                );
              })}

              {hoveredPt && (
                <g
                  transform={`translate(${Math.min(
                    Math.max(hoveredPt.x - 65, 50),
                    chartGeometry.width - 140
                  )}, ${Math.max(
                    Math.min(hoveredPt.yIncome, hoveredPt.yExpense) - 62,
                    4
                  )})`}
                  style={{ pointerEvents: 'none' }}
                >
                  <rect
                    width="130"
                    height="50"
                    rx="7"
                    fill="#0f172a"
                    opacity="0.95"
                  />
                  <text
                    x="65"
                    y="14"
                    textAnchor="middle"
                    fontSize="9"
                    fill="#94a3b8"
                  >
                    {hoveredPt.date}
                  </text>
                  <text
                    x="65"
                    y="28"
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="bold"
                    fill="#34d399"
                  >
                    In: ₹{hoveredPt.income.toFixed(0)} | Out: ₹
                    {hoveredPt.expense.toFixed(0)}
                  </text>
                  <text
                    x="65"
                    y="42"
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="bold"
                    fill={hoveredPt.net >= 0 ? '#60a5fa' : '#fb7185'}
                  >
                    Net: {hoveredPt.net >= 0 ? '+' : '-'}₹
                    {Math.abs(hoveredPt.net).toFixed(0)}
                  </text>
                </g>
              )}
            </svg>
          </div>
        )}
      </section>

      {/* EXPENSE TABLE & PRINTABLE RECEIPT */}
      <section className="pnl-two-col" style={{ marginBottom: 0 }}>
        <div className="card no-padding" style={{ marginBottom: 0 }}>
          <div className="table-header-bar">
            <h3>Recorded Expenses ({filteredExpenses.length})</h3>
            <button
              type="button"
              onClick={handleExportPnLExcel}
              className="btn-emerald"
            >
              <Download size={15} />
              Export CSV
            </button>
          </div>

          {filteredExpenses.length === 0 ? (
            <div className="empty-history-state">
              <p className="bold-text">No expenses recorded for this period</p>
              <p className="muted-text">
                Staff can log daily expenses from the Create Bill screen.
              </p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="sales-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Item</th>
                    <th>Qty</th>
                    <th className="text-right">Price</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredExpenses.map((exp) => (
                    <tr key={exp.id}>
                      <td className="muted-text">{exp.isoDate}</td>
                      <td className="bold-text">{exp.item}</td>
                      <td className="muted-text">{exp.qty || '-'}</td>
                      <td
                        className="text-right bold-text"
                        style={{ color: '#e11d48' }}
                      >
                        ₹{Number(exp.amount || 0).toFixed(2)}
                      </td>
                      <td className="text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteExpense(exp.id)}
                          className="btn-icon-danger"
                          title="Delete Expense"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card" style={{ marginBottom: 0 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '12px',
            }}
          >
            <h3 className="card-heading">P&amp;L Summary Bill</h3>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-primary"
              style={{ padding: '9px 14px', fontSize: '13px' }}
            >
              <Printer size={16} />
              Print
            </button>
          </div>

          <div className="pnl-receipt-card">
            <div className="receipt-top-center dashed-bottom">
              <p className="shop-receipt-name">HAPPY HOUR</p>
              <p style={{ fontSize: '12px', fontWeight: '700' }}>
                PROFIT &amp; LOSS STATEMENT
              </p>
              <p style={{ fontSize: '11px', color: '#475569', marginTop: '4px' }}>
                {getActiveFilterLabel()}
              </p>
            </div>

            <div style={{ marginBottom: '10px' }}>
              <p
                style={{
                  fontSize: '11px',
                  fontWeight: '800',
                  marginBottom: '6px',
                  color: '#475569',
                }}
              >
                EXPENSES BREAKDOWN:
              </p>
              {filteredExpenses.length === 0 ? (
                <p style={{ fontSize: '12px', color: '#64748b' }}>
                  No expenses in this period
                </p>
              ) : (
                filteredExpenses.map((exp) => (
                  <div key={exp.id} className="pnl-receipt-row">
                    <span>
                      {exp.item}
                      {exp.qty ? ` (${exp.qty})` : ''} · {exp.isoDate?.slice(5)}
                    </span>
                    <span>₹{Number(exp.amount || 0).toFixed(2)}</span>
                  </div>
                ))
              )}
            </div>

            <div className="dashed-top">
              <div className="pnl-receipt-row">
                <span>TOTAL SALES ({filteredSales.length} Bills):</span>
                <span style={{ fontWeight: '700' }}>
                  +₹{totalIncome.toFixed(2)}
                </span>
              </div>
              <div className="pnl-receipt-row">
                <span>TOTAL EXPENSES:</span>
                <span style={{ fontWeight: '700' }}>
                  -₹{totalExpense.toFixed(2)}
                </span>
              </div>
              <div className="pnl-receipt-total">
                <span>{isProfit ? 'NET PROFIT:' : 'NET LOSS:'}</span>
                <span>
                  {isProfit ? '+' : '-'}₹{Math.abs(netProfitLoss).toFixed(2)}
                </span>
              </div>
            </div>

            <p className="thank-you-text">
              Generated on {new Date().toLocaleDateString('en-GB')}
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}