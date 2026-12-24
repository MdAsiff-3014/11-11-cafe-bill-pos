import React, { useState, useEffect, useMemo } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Printer,
  Filter,
  RotateCcw,
  Trash2,
  Download,
  BarChart3,
  IndianRupee,
} from 'lucide-react';

const DEFAULT_API = 'https://happy-hour-backend-tzhy.onrender.com/api';

const getTodayIST = () =>
  new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

export default function ProfitLossPage({
  sales = [],
  apiBase,
  accessPassword,
}) {
  const RAW_API = (
    apiBase ||
    import.meta.env.VITE_API_URL ||
    DEFAULT_API
  ).replace(/\/+$/, '');
  const API_BASE = RAW_API.endsWith('/api') ? RAW_API : `${RAW_API}/api`;

  const todayISO = getTodayIST();
  const currentMonthISO = todayISO.slice(0, 7);

  const [filterMode, setFilterMode] = useState('today');
  const [selectedMonth, setSelectedMonth] = useState(currentMonthISO);
  const [fromDate, setFromDate] = useState(todayISO);
  const [toDate, setToDate] = useState(todayISO);

  const [expenses, setExpenses] = useState([]);
  const [loadingExp, setLoadingExp] = useState(true);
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

  // Load expenses from backend (synced with BillingPage Today's Expenses)
  useEffect(() => {
    const fetchExpenses = async () => {
      setLoadingExp(true);
      try {
        const headers = accessPassword
          ? { 'x-access-password': accessPassword }
          : {};
        const res = await fetch(`${API_BASE}/expenses`, { headers });
        if (res.ok) {
          const data = await res.json();
          const normalized = (Array.isArray(data) ? data : []).map((e) => ({
            ...e,
            id: e._id || e.id,
            isoDate: normalizeDate(e.isoDate || e.date) || todayISO,
          }));
          setExpenses(normalized);
          localStorage.setItem(
            'cafe1111ExpensesCache',
            JSON.stringify(normalized)
          );
          setLoadingExp(false);
          return;
        }
      } catch (err) {
        console.error('Fetch P&L expenses error:', err);
      }

      const cachedAll = localStorage.getItem('cafe1111ExpensesCache');
      const cachedToday = localStorage.getItem(`cafe1111DailyExp_${todayISO}`);
      try {
        if (cachedAll) {
          setExpenses(JSON.parse(cachedAll));
        } else if (cachedToday) {
          setExpenses(JSON.parse(cachedToday));
        } else {
          setExpenses([]);
        }
      } catch {
        setExpenses([]);
      } finally {
        setLoadingExp(false);
      }
    };

    fetchExpenses();
  }, [API_BASE, accessPassword, todayISO]);

  // Delete Expense entry
  const handleDeleteExpense = async (exp) => {
    const expId = exp._id || exp.id;
    if (!expId) return;
    if (!window.confirm(`Delete expense "${exp.item}"?`)) return;

    try {
      const headers = accessPassword
        ? { 'x-access-password': accessPassword }
        : {};
      await fetch(`${API_BASE}/expenses/${expId}`, {
        method: 'DELETE',
        headers,
      }).catch(() => {});

      const updated = expenses.filter((item) => (item._id || item.id) !== expId);
      setExpenses(updated);
      localStorage.setItem('cafe1111ExpensesCache', JSON.stringify(updated));
    } catch (err) {
      console.error('Delete expense error:', err);
    }
  };

  // Filter Sales by selected period
  const filteredSales = useMemo(() => {
    return (Array.isArray(sales) ? sales : []).filter((s) => {
      const iso = normalizeDate(s.isoDate || s.date);
      if (filterMode === 'today') return iso === todayISO;
      if (filterMode === 'month') return iso.startsWith(selectedMonth);
      if (filterMode === 'dateRange') {
        if (fromDate && iso < fromDate) return false;
        if (toDate && iso > toDate) return false;
        return true;
      }
      return true;
    });
  }, [sales, filterMode, todayISO, selectedMonth, fromDate, toDate]);

  // Filter Expenses by selected period
  const filteredExpenses = useMemo(() => {
    return expenses.filter((e) => {
      const iso = normalizeDate(e.isoDate || e.date);
      if (filterMode === 'today') return iso === todayISO;
      if (filterMode === 'month') return iso.startsWith(selectedMonth);
      if (filterMode === 'dateRange') {
        if (fromDate && iso < fromDate) return false;
        if (toDate && iso > toDate) return false;
        return true;
      }
      return true;
    });
  }, [expenses, filterMode, todayISO, selectedMonth, fromDate, toDate]);

  const totalSales = useMemo(
    () => filteredSales.reduce((sum, s) => sum + (Number(s.total) || 0), 0),
    [filteredSales]
  );

  const totalExpense = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0),
    [filteredExpenses]
  );

  const netProfit = totalSales - totalExpense;
  const isProfit = netProfit >= 0;

  const getActiveFilterLabel = () => {
    if (filterMode === 'today') return `Today (${todayISO})`;
    if (filterMode === 'month') return `Month: ${selectedMonth}`;
    if (filterMode === 'dateRange') return `${fromDate} to ${toDate}`;
    return 'All Time Records';
  };

  // Sales vs Expense Chart Data Series
  const chartSeries = useMemo(() => {
    const map = {};
    filteredSales.forEach((s) => {
      const iso = normalizeDate(s.isoDate || s.date);
      if (!iso) return;
      if (!map[iso]) map[iso] = { sales: 0, expense: 0 };
      map[iso].sales += Number(s.total) || 0;
    });
    filteredExpenses.forEach((e) => {
      const iso = normalizeDate(e.isoDate || e.date);
      if (!iso) return;
      if (!map[iso]) map[iso] = { sales: 0, expense: 0 };
      map[iso].expense += Number(e.amount) || 0;
    });

    return Object.keys(map)
      .sort()
      .map((d) => ({
        date: d,
        shortDate: d.slice(5),
        sales: map[d].sales,
        expense: map[d].expense,
      }));
  }, [filteredSales, filteredExpenses]);

  const chartGeometry = useMemo(() => {
    if (chartSeries.length === 0) return null;
    const width = 760;
    const height = 225;
    const padX = 48;
    const padTop = 28;
    const padBottom = 30;

    const maxVal = Math.max(
      ...chartSeries.map((c) => Math.max(c.sales, c.expense)),
      100
    );
    const plotW = width - padX * 2;
    const plotH = height - padTop - padBottom;

    const points = chartSeries.map((item, idx) => {
      const x =
        chartSeries.length === 1
          ? width / 2
          : padX + (idx / (chartSeries.length - 1)) * plotW;
      const ySales = padTop + plotH - (item.sales / maxVal) * plotH;
      const yExpense = padTop + plotH - (item.expense / maxVal) * plotH;
      return { ...item, x, ySales, yExpense };
    });

    const salesPath = points
      .map(
        (p, i) =>
          `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.ySales.toFixed(1)}`
      )
      .join(' ');

    const expensePath = points
      .map(
        (p, i) =>
          `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.yExpense.toFixed(1)}`
      )
      .join(' ');

    const salesAreaPath =
      points.length === 1
        ? `M ${points[0].x - 30} ${padTop + plotH} L ${points[0].x - 30} ${
            points[0].ySales
          } L ${points[0].x + 30} ${points[0].ySales} L ${points[0].x + 30} ${
            padTop + plotH
          } Z`
        : `${salesPath} L ${points[points.length - 1].x.toFixed(1)} ${(
            padTop + plotH
          ).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(
            1
          )} Z`;

    return {
      width,
      height,
      padX,
      padTop,
      padBottom,
      maxVal,
      points,
      salesPath,
      expensePath,
      salesAreaPath,
    };
  }, [chartSeries]);

  // Export Expenses to Excel (.csv)
  const handleExportExpensesExcel = () => {
    if (!filteredExpenses || filteredExpenses.length === 0) {
      alert('No expense records available to download.');
      return;
    }

    const headers = ['Date', 'Time', 'Expense Item', 'Qty', 'Amount (INR)'];
    const rows = filteredExpenses.map((e) => [
      `"${normalizeDate(e.isoDate || e.date)}"`,
      `"${e.time || '-'}"`,
      `"${(e.item || '').replace(/"/g, '""')}"`,
      `"${(e.qty || '1').replace(/"/g, '""')}"`,
      Number(e.amount || 0).toFixed(2),
    ]);

    const csvString = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const safeLabel = getActiveFilterLabel().replace(/[^a-zA-Z0-9_-]/g, '_');
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `11_11_Cafe_Expenses_${safeLabel}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Dedicated P&L Print Trigger (Fixes blank page issue)
  const handlePrintPnL = () => {
    document.body.classList.remove('print-thermal-mode');
    document.body.classList.add('print-pnl-mode');
    window.print();
    setTimeout(() => {
      document.body.classList.remove('print-pnl-mode');
    }, 1000);
  };

  const chartAnimKey = `${filterMode}-${selectedMonth}-${fromDate}-${toDate}-${chartSeries.length}`;

  return (
    <main className="main-container medium-container">
      {/* 1. HEADER & FILTER BAR */}
      <section className="dashboard-header-card">
        <div className="dashboard-top-bar">
          <div className="filter-title-box">
            <Filter size={20} className="indigo-icon" />
            <div>
              <h2 className="card-heading">
                11:11 Cafe · Owner Profit &amp; Loss Dashboard
              </h2>
              <p className="muted-text">
                Period: <strong>{getActiveFilterLabel()}</strong> · Daily
                Expenses Synced from Billing Desk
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
                className={`filter-pill-btn ${
                  filterMode === tab.id ? 'active' : ''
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
              className={`filter-pill-btn ${
                filterMode === 'all' ? 'active' : ''
              }`}
            >
              <RotateCcw size={13} />
              All History
            </button>
          </div>
        </div>

        {filterMode === 'month' && (
          <div className="filter-inputs-bar">
            <div>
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
            <div>
              <label className="small-label">FROM DATE</label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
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

      {/* 2. 3-CARD P&L SUMMARY GRID */}
      <section className="pnl-summary-grid">
        <div className="highlight-card emerald-highlight">
          <div className="highlight-icon emerald-bg">
            <IndianRupee size={22} />
          </div>
          <div>
            <span className="small-label">TOTAL SALES</span>
            <p className="highlight-amount emerald">
              ₹{totalSales.toFixed(2)}
            </p>
            <p className="muted-text">{filteredSales.length} Orders</p>
          </div>
        </div>

        <div className="highlight-card rose-highlight">
          <div className="highlight-icon rose-bg">
            <Wallet size={22} />
          </div>
          <div>
            <span className="small-label">TOTAL EXPENSES</span>
            <p className="highlight-amount rose">
              ₹{totalExpense.toFixed(2)}
            </p>
            <p className="muted-text">{filteredExpenses.length} Entries</p>
          </div>
        </div>

        <div
          className={`highlight-card ${
            isProfit ? 'indigo-highlight' : 'rose-highlight'
          }`}
        >
          <div
            className={`highlight-icon ${isProfit ? 'indigo-bg' : 'rose-bg'}`}
          >
            {isProfit ? <TrendingUp size={22} /> : <TrendingDown size={22} />}
          </div>
          <div>
            <span className="small-label">
              {isProfit ? 'NET PROFIT' : 'NET LOSS'}
            </span>
            <p className={`highlight-amount ${isProfit ? 'indigo' : 'rose'}`}>
              {isProfit ? '+' : '-'}₹{Math.abs(netProfit).toFixed(2)}
            </p>
            <p className="muted-text">{getActiveFilterLabel()}</p>
          </div>
        </div>
      </section>

      {/* 3. SALES VS EXPENSE ANIMATED GRAPH */}
      <section className="card trading-chart-card">
        <div className="chart-header-row">
          <div className="chart-title-wrap">
            <BarChart3 size={20} className="indigo-icon" />
            <div>
              <h3 className="card-heading">Sales vs Expense Comparison</h3>
              <p className="muted-text">{getActiveFilterLabel()}</p>
            </div>
          </div>

          <div className="chart-legend-row">
            <span className="legend-item">
              <span className="legend-dot green" />
              Sales (₹{totalSales.toFixed(0)})
            </span>
            <span className="legend-item">
              <span className="legend-dot red" />
              Expenses (₹{totalExpense.toFixed(0)})
            </span>
          </div>
        </div>

        {!chartGeometry ? (
          <div className="empty-chart-box">
            No sales or expense records to plot for {getActiveFilterLabel()}
          </div>
        ) : (
          <div className="trading-svg-wrapper">
            <svg
              key={chartAnimKey}
              viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
              className="trading-svg"
            >
              <defs>
                <linearGradient
                  id="pnlSalesAreaGrad"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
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
                const labelVal = Math.round(
                  chartGeometry.maxVal * (1 - ratio)
                );
                return (
                  <g key={idx}>
                    <line
                      x1={chartGeometry.padX}
                      y1={yPos}
                      x2={chartGeometry.width - chartGeometry.padX}
                      y2={yPos}
                      stroke="#cbd5e1"
                      strokeDasharray="4 4"
                      strokeWidth="1"
                    />
                    <text
                      x={chartGeometry.padX - 6}
                      y={yPos + 4}
                      textAnchor="end"
                      fontSize="10"
                      fill="#475569"
                    >
                      ₹{labelVal}
                    </text>
                  </g>
                );
              })}

              <path
                d={chartGeometry.salesAreaPath}
                fill="url(#pnlSalesAreaGrad)"
                className="anim-area-fade"
              />
              <path
                d={chartGeometry.salesPath}
                fill="none"
                stroke="#059669"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="anim-line-draw"
              />
              <path
                d={chartGeometry.expensePath}
                fill="none"
                stroke="#e11d48"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="anim-line-draw-delay"
              />

              {chartGeometry.points.map((pt, i) => {
                const delaySec = Math.min(0.2 + i * 0.1, 1.1);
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
                    <circle
                      cx={pt.x}
                      cy={pt.ySales}
                      r="4.8"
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
                        fill="#334155"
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
                    Math.max(hoveredPt.x - 62, 48),
                    chartGeometry.width - 135
                  )}, 6)`}
                  style={{ pointerEvents: 'none' }}
                >
                  <rect
                    width="124"
                    height="50"
                    rx="7"
                    fill="#0f172a"
                    opacity="0.95"
                  />
                  <text
                    x="62"
                    y="14"
                    textAnchor="middle"
                    fontSize="9"
                    fill="#cbd5e1"
                  >
                    {hoveredPt.date}
                  </text>
                  <text
                    x="62"
                    y="29"
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="bold"
                    fill="#34d399"
                  >
                    Sales: ₹{hoveredPt.sales.toFixed(0)}
                  </text>
                  <text
                    x="62"
                    y="43"
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="bold"
                    fill="#fda4af"
                  >
                    Expense: ₹{hoveredPt.expense.toFixed(0)}
                  </text>
                </g>
              )}
            </svg>
          </div>
        )}
      </section>

      {/* 4. TWO-COLUMN: LEFT EXPENSES TABLE + EXCEL DOWNLOAD | RIGHT PRINTABLE SLIP */}
      <section className="pnl-two-col">
        {/* LEFT COLUMN: EXPENSE RECORDS & EXCEL DOWNLOAD */}
        <div className="card no-padding">
          <div className="table-header-bar">
            <h3>Cafe Expenses ({filteredExpenses.length})</h3>
            <button
              type="button"
              onClick={handleExportExpensesExcel}
              className="btn-emerald"
            >
              <Download size={16} />
              Download Excel
            </button>
          </div>

          <div className="table-responsive">
            <table className="sales-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Expense Item</th>
                  <th>Qty</th>
                  <th className="text-right">Amount</th>
                  <th style={{ textAlign: 'center' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {loadingExp ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="muted-text"
                      style={{ textAlign: 'center', padding: '20px' }}
                    >
                      Loading expenses...
                    </td>
                  </tr>
                ) : filteredExpenses.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="muted-text"
                      style={{ textAlign: 'center', padding: '24px' }}
                    >
                      No expenses recorded for {getActiveFilterLabel()}.
                    </td>
                  </tr>
                ) : (
                  filteredExpenses.map((exp) => (
                    <tr key={exp.id || exp._id}>
                      <td className="muted-text">
                        {normalizeDate(exp.isoDate || exp.date)}
                      </td>
                      <td className="bold-text">{exp.item}</td>
                      <td className="muted-text">{exp.qty || '1'}</td>
                      <td
                        className="text-right bold-text"
                        style={{ color: '#be123c' }}
                      >
                        ₹{Number(exp.amount || 0).toFixed(2)}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          type="button"
                          onClick={() => handleDeleteExpense(exp)}
                          className="menu-action-btn delete"
                          title="Delete Expense"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* RIGHT COLUMN: COMPACT NIGHTLY P&L RECEIPT SLIP (PRINTABLE) */}
        <div className="form-stack">
          <div className="pnl-receipt-card">
            <div className="receipt-top-center dashed-bottom">
              <h4 className="shop-receipt-name">11:11 CAFE</h4>
              <p className="receipt-meta">PROFIT &amp; LOSS SUMMARY SLIP</p>
              <p className="receipt-meta" style={{ marginTop: '4px' }}>
                Period: <strong>{getActiveFilterLabel()}</strong>
              </p>
            </div>

            <div className="pnl-receipt-row">
              <span>Total Orders:</span>
              <span className="bold-text">{filteredSales.length}</span>
            </div>

            <div className="pnl-receipt-row">
              <span>Total Sales Revenue:</span>
              <span className="bold-text">₹{totalSales.toFixed(2)}</span>
            </div>

            <div className="pnl-receipt-row">
              <span>Total Cafe Expenses:</span>
              <span className="bold-text">₹{totalExpense.toFixed(2)}</span>
            </div>

            <div className="pnl-receipt-total">
              <span>{isProfit ? 'NET PROFIT:' : 'NET LOSS:'}</span>
              <span>
                {isProfit ? '+' : '-'}₹{Math.abs(netProfit).toFixed(2)}
              </span>
            </div>

            <p className="thank-you-text">
              Generated on {todayISO} · 11:11 Cafe POS
            </p>
          </div>

          <button
            type="button"
            onClick={handlePrintPnL}
            className="btn-primary full-width"
          >
            <Printer size={18} />
            Print Profit &amp; Loss Slip
          </button>
        </div>
      </section>
    </main>
  );
}