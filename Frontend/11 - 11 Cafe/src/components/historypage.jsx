import React, { useState, useMemo } from 'react';
import {
  Download,
  Calendar,
  Filter,
  RotateCcw,
  TrendingUp,
  Receipt,
  Package,
  IndianRupee,
  BarChart3,
  Search,
  CreditCard,
} from 'lucide-react';

export default function HistoryPage({ sales = [] }) {
  const [filterMode, setFilterMode] = useState('today');
  const [searchTerm, setSearchTerm] = useState('');

  // Current date in IST (YYYY-MM-DD)
  const todayISO = new Date().toLocaleDateString('en-CA', {
    timeZone: 'Asia/Kolkata',
  });
  const currentMonthISO = todayISO.slice(0, 7);

  const [selectedMonth, setSelectedMonth] = useState(currentMonthISO);
  const [fromDate, setFromDate] = useState(todayISO);
  const [toDate, setToDate] = useState(todayISO);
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

  const isTakeawayOrder = (type) =>
    type === 'Takeaway' || type === 'Take Home';

  const todayRevenue = useMemo(() => {
    return sales
      .filter((s) => normalizeDate(s.isoDate || s.date) === todayISO)
      .reduce((sum, s) => sum + (Number(s.total) || 0), 0);
  }, [sales, todayISO]);

  const allTimeRevenue = useMemo(() => {
    return sales.reduce((sum, s) => sum + (Number(s.total) || 0), 0);
  }, [sales]);

  const filteredSales = useMemo(() => {
    return sales.filter((s) => {
      const iso = normalizeDate(s.isoDate || s.date);
      let matchesDate = true;
      if (filterMode === 'today') matchesDate = iso === todayISO;
      else if (filterMode === 'month')
        matchesDate = iso.startsWith(selectedMonth);
      else if (filterMode === 'dateRange') {
        if (fromDate && iso < fromDate) matchesDate = false;
        if (toDate && iso > toDate) matchesDate = false;
      }

      if (!matchesDate) return false;

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const billMatch = String(s.id || s.billNumber || '').includes(q);
        const custMatch = (s.customer || '').toLowerCase().includes(q);
        const phoneMatch = (s.customerPhone || '').toLowerCase().includes(q);
        return billMatch || custMatch || phoneMatch;
      }
      return true;
    });
  }, [
    sales,
    filterMode,
    todayISO,
    selectedMonth,
    fromDate,
    toDate,
    searchTerm,
  ]);

  const filteredRevenue = filteredSales.reduce(
    (sum, s) => sum + (Number(s.total) || 0),
    0
  );
  const totalBills = filteredSales.length;
  const takeawayCount = filteredSales.filter((s) =>
    isTakeawayOrder(s.orderType)
  ).length;
  const diningCount = totalBills - takeawayCount;

  const paymentStats = useMemo(() => {
    const totals = { Cash: 0, UPI: 0, Card: 0 };
    filteredSales.forEach((s) => {
      const mode = s.payment || 'Cash';
      totals[mode] = (totals[mode] || 0) + (Number(s.total) || 0);
    });
    return totals;
  }, [filteredSales]);

  const chartSeries = useMemo(() => {
    const grouped = {};
    filteredSales.forEach((s) => {
      const iso = normalizeDate(s.isoDate || s.date);
      if (!iso) return;
      grouped[iso] = (grouped[iso] || 0) + (Number(s.total) || 0);
    });

    const sortedDates = Object.keys(grouped).sort();
    return sortedDates.map((d) => ({
      date: d,
      shortDate: d.slice(5),
      amount: grouped[d],
    }));
  }, [filteredSales]);

  const chartGeometry = useMemo(() => {
    if (chartSeries.length === 0) return null;
    const width = 760;
    const height = 220;
    const padX = 44;
    const padTop = 30;
    const padBottom = 30;

    const maxVal = Math.max(...chartSeries.map((c) => c.amount), 100);
    const plotW = width - padX * 2;
    const plotH = height - padTop - padBottom;

    const points = chartSeries.map((item, idx) => {
      const x =
        chartSeries.length === 1
          ? width / 2
          : padX + (idx / (chartSeries.length - 1)) * plotW;
      const y = padTop + plotH - (item.amount / maxVal) * plotH;
      return { ...item, x, y };
    });

    const linePath = points
      .map(
        (p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`
      )
      .join(' ');

    const areaPath =
      points.length === 1
        ? `M ${points[0].x - 30} ${padTop + plotH} L ${points[0].x - 30} ${
            points[0].y
          } L ${points[0].x + 30} ${points[0].y} L ${points[0].x + 30} ${
            padTop + plotH
          } Z`
        : `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(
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
      linePath,
      areaPath,
    };
  }, [chartSeries]);

  const getActiveFilterLabel = () => {
    if (filterMode === 'today') return `Today (${todayISO})`;
    if (filterMode === 'month') return `Month: ${selectedMonth}`;
    if (filterMode === 'dateRange') return `${fromDate} to ${toDate}`;
    return 'All Time Records';
  };

  const handleExportExcel = () => {
    if (!filteredSales || filteredSales.length === 0) {
      alert('No sales records available to download.');
      return;
    }

    const headers = [
      'Order #',
      'Date',
      'Time',
      'Customer',
      'Phone',
      'Type',
      'Payment',
      'Items',
      'Total (INR)',
    ];

    const rows = filteredSales.map((s) => {
      const itemsSummary = Array.isArray(s.items)
        ? s.items.map((i) => `${i.name} x ${i.qty}`).join(', ')
        : '';

      return [
        `#${s.id}`,
        `"${s.date || ''}"`,
        `"${s.time || ''}"`,
        `"${(s.customer || 'Walk-in Customer').replace(/"/g, '""')}"`,
        `"${s.customerPhone || '-'}"`,
        `"${s.orderType || ''}"`,
        `"${s.payment || ''}"`,
        `"${itemsSummary.replace(/"/g, '""')}"`,
        s.total ? Number(s.total).toFixed(2) : '0.00',
      ].join(',');
    });

    const csvString = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const safeLabel = getActiveFilterLabel().replace(/[^a-zA-Z0-9_-]/g, '_');
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `11_11_Cafe_Sales_${safeLabel}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const chartAnimKey = `${filterMode}-${selectedMonth}-${fromDate}-${toDate}-${chartSeries.length}`;

  return (
    <main className="main-container medium-container">
      {/* 1. DASHBOARD HEADER & DATE FILTER BAR */}
      <section className="dashboard-header-card">
        <div className="dashboard-top-bar">
          <div className="filter-title-box">
            <Filter size={20} className="indigo-icon" />
            <div>
              <h2 className="card-heading">
                11:11 Cafe · Sales Analytics Dashboard
              </h2>
              <p className="muted-text">
                Period: <strong>{getActiveFilterLabel()}</strong> · Overall
                Revenue: <strong>₹{allTimeRevenue.toFixed(0)}</strong>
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

      {/* 2. UNIFIED 4-CARD DASHBOARD KPI GRID */}
      <section className="dashboard-kpi-grid">
        <div className="highlight-card emerald-highlight">
          <div className="highlight-icon emerald-bg">
            <IndianRupee size={22} />
          </div>
          <div>
            <span className="small-label">TODAY&apos;S REVENUE</span>
            <p className="highlight-amount emerald">
              ₹{todayRevenue.toFixed(0)}
            </p>
            <p className="muted-text">{todayISO}</p>
          </div>
        </div>

        <div className="highlight-card indigo-highlight">
          <div className="highlight-icon indigo-bg">
            <TrendingUp size={22} />
          </div>
          <div>
            <span className="small-label">FILTERED REVENUE</span>
            <p className="highlight-amount indigo">
              ₹{filteredRevenue.toFixed(0)}
            </p>
            <p className="muted-text">All-time: ₹{allTimeRevenue.toFixed(0)}</p>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-wrap slate-bg">
            <Receipt size={22} />
          </div>
          <div>
            <p className="small-label">TOTAL ORDERS</p>
            <p className="kpi-value">{totalBills}</p>
            <p className="muted-text">
              Dining: {diningCount} · Takeaway: {takeawayCount}
            </p>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-wrap amber-bg">
            <Package size={22} />
          </div>
          <div>
            <p className="small-label">TAKEAWAY ORDERS</p>
            <p className="kpi-value">{takeawayCount}</p>
            <p className="muted-text">
              {totalBills > 0
                ? `${Math.round((takeawayCount / totalBills) * 100)}% of orders`
                : '0% of orders'}
            </p>
          </div>
        </div>
      </section>

      {/* 3. SPLIT ANALYTICS PANEL: LEFT TREND GRAPH + RIGHT PAYMENT & EXPORT */}
      <section className="dashboard-split-grid">
        <div className="card trading-chart-card">
          <div className="chart-header-row">
            <div className="chart-title-wrap">
              <BarChart3 size={20} className="emerald-icon" />
              <div>
                <h3 className="card-heading">Sales Growth Trend</h3>
                <p className="muted-text">{getActiveFilterLabel()}</p>
              </div>
            </div>
            <span className="chart-live-badge">
              Peak: ₹
              {chartSeries.length > 0
                ? Math.max(...chartSeries.map((c) => c.amount)).toFixed(0)
                : 0}
            </span>
          </div>

          {!chartGeometry ? (
            <div className="empty-chart-box">
              No sales data to plot for {getActiveFilterLabel()}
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
                    id="tradingAreaGrad"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#10b981" stopOpacity="0.35" />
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
                  d={chartGeometry.areaPath}
                  fill="url(#tradingAreaGrad)"
                  className="anim-area-fade"
                />
                <path
                  d={chartGeometry.linePath}
                  fill="none"
                  stroke="#059669"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="anim-line-draw"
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
                          cy={pt.y}
                          r="6"
                          fill="#10b981"
                          className="anim-pulse-ring"
                        />
                      )}
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r="5"
                        fill="#ffffff"
                        stroke="#059669"
                        strokeWidth="2.5"
                        className="chart-interactive-point"
                      />
                      <text
                        x={pt.x}
                        y={pt.y - 10}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="700"
                        fill="#065f46"
                      >
                        ₹{Math.round(pt.amount)}
                      </text>
                      {(chartGeometry.points.length <= 10 ||
                        i % Math.ceil(chartGeometry.points.length / 8) ===
                          0) && (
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
                      Math.max(hoveredPt.x - 56, 48),
                      chartGeometry.width - 125
                    )}, ${Math.max(hoveredPt.y - 54, 4)})`}
                    style={{ pointerEvents: 'none' }}
                  >
                    <rect
                      width="112"
                      height="38"
                      rx="7"
                      fill="#0f172a"
                      opacity="0.95"
                    />
                    <text
                      x="56"
                      y="14"
                      textAnchor="middle"
                      fontSize="9"
                      fill="#cbd5e1"
                    >
                      {hoveredPt.date}
                    </text>
                    <text
                      x="56"
                      y="29"
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="bold"
                      fill="#34d399"
                    >
                      Sales: ₹{hoveredPt.amount.toFixed(0)}
                    </text>
                  </g>
                )}
              </svg>
            </div>
          )}
        </div>

        {/* RIGHT PANEL: PAYMENT BREAKDOWN & EXCEL REPORT */}
        <div className="card form-stack">
          <div className="chart-header-row">
            <div className="chart-title-wrap">
              <CreditCard size={20} className="indigo-icon" />
              <div>
                <h3 className="card-heading">Payment Breakdown</h3>
                <p className="muted-text">Filtered collection modes</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleExportExcel}
              className="btn-emerald"
            >
              <Download size={16} />
              Download
            </button>
          </div>

          <div className="order-type-box form-stack">
            <div className="total-row">
              <span>Cash Collection</span>
              <span className="bold-text">
                ₹{(paymentStats.Cash || 0).toFixed(2)}
              </span>
            </div>
            <div className="total-row">
              <span>UPI / QR Payments</span>
              <span className="bold-text">
                ₹{(paymentStats.UPI || 0).toFixed(2)}
              </span>
            </div>
            <div className="total-row">
              <span>Card Payments</span>
              <span className="bold-text">
                ₹{(paymentStats.Card || 0).toFixed(2)}
              </span>
            </div>
            <div className="grand-total-row">
              <span>Period Total</span>
              <span className="grand-total-amount">
                ₹{filteredRevenue.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 4. FULL-WIDTH TRANSACTIONS TABLE & SEARCH BAR */}
      <section className="card no-padding">
        <div className="table-header-bar">
          <h3>Transactions ({filteredSales.length})</h3>
          <div className="search-box" style={{ maxWidth: '280px' }}>
            <Search size={16} className="search-icon" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search Order #, Name, Phone..."
              className="input-field search-input"
            />
          </div>
        </div>

        {filteredSales.length === 0 ? (
          <div className="empty-history-state">
            <Calendar size={36} className="muted-text" />
            <p className="bold-text">No sales found for this selection</p>
            <p className="muted-text">
              Try choosing another date, month, or click &quot;All
              History&quot;.
            </p>
          </div>
        ) : (
          <>
            <div className="table-responsive desktop-table-view">
              <table className="sales-table">
                <thead>
                  <tr>
                    <th>Order #</th>
                    <th>Date &amp; Time</th>
                    <th>Customer</th>
                    <th>Phone</th>
                    <th>Type</th>
                    <th>Payment</th>
                    <th>Items</th>
                    <th className="text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSales.map((s) => (
                    <tr key={s.id}>
                      <td className="bill-id-cell">#{s.id}</td>
                      <td>
                        {s.date} · {s.time}
                      </td>
                      <td className="bold-text">{s.customer}</td>
                      <td className="muted-text">{s.customerPhone || '—'}</td>
                      <td>
                        <span
                          className={`pill-badge ${
                            isTakeawayOrder(s.orderType)
                              ? 'pill-amber'
                              : 'pill-indigo'
                          }`}
                        >
                          {s.orderType}
                        </span>
                      </td>
                      <td>{s.payment}</td>
                      <td>
                        {s.items.map((i) => `${i.name} × ${i.qty}`).join(', ')}
                      </td>
                      <td className="text-right bold-text">
                        ₹{Number(s.total || 0).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mobile-sales-cards">
              {filteredSales.map((s) => (
                <div key={s.id} className="mobile-sale-item">
                  <div className="mobile-sale-top">
                    <span className="bill-id-cell">Order #{s.id}</span>
                    <span className="mobile-sale-total">
                      ₹{Number(s.total || 0).toFixed(2)}
                    </span>
                  </div>
                  <div className="mobile-sale-meta">
                    <span>{s.customer}</span>
                    {s.customerPhone && (
                      <>
                        <span>•</span>
                        <span>{s.customerPhone}</span>
                      </>
                    )}
                    <span>•</span>
                    <span>
                      {s.date} ({s.time})
                    </span>
                  </div>
                  <p className="mobile-sale-items">
                    {s.items.map((i) => `${i.name} × ${i.qty}`).join(', ')}
                  </p>
                  <div className="mobile-sale-badges">
                    <span
                      className={`pill-badge ${
                        isTakeawayOrder(s.orderType)
                          ? 'pill-amber'
                          : 'pill-indigo'
                      }`}
                    >
                      {s.orderType}
                    </span>
                    <span className="pill-badge pill-slate">{s.payment}</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
    </main>
  );
}