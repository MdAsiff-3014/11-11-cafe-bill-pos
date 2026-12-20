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
} from 'lucide-react';

export default function HistoryPage({ sales = [] }) {
  const [filterMode, setFilterMode] = useState('today');
  const [searchTerm, setSearchTerm] = useState('');

  // இந்திய நேரப்படி (IST) இன்றைய தேதி YYYY-MM-DD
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
      else if (filterMode === 'month') matchesDate = iso.startsWith(selectedMonth);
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
  }, [sales, filterMode, todayISO, selectedMonth, fromDate, toDate, searchTerm]);

  const filteredRevenue = filteredSales.reduce(
    (sum, s) => sum + (Number(s.total) || 0),
    0
  );
  const totalBills = filteredSales.length;
  const takeHomeCount = filteredSales.filter(
    (s) => s.orderType === 'Take Home'
  ).length;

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
    const height = 215;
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
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');

    const areaPath =
      points.length === 1
        ? `M ${points[0].x - 30} ${padTop + plotH} L ${points[0].x - 30} ${points[0].y} L ${points[0].x + 30} ${points[0].y} L ${points[0].x + 30} ${padTop + plotH} Z`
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
      alert('Download panna sales records edhuvum illai!');
      return;
    }

    const headers = [
      'Bill #',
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
    link.setAttribute('download', `Happy_Hour_Sales_${safeLabel}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const chartAnimKey = `${filterMode}-${selectedMonth}-${fromDate}-${toDate}-${chartSeries.length}`;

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
              <h2 className="card-heading">Sales Analytics Dashboard</h2>
              <p className="muted-text">
                Period: <strong>{getActiveFilterLabel()}</strong>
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

      {/* TODAY & OVERALL REVENUE HIGHLIGHT CARDS */}
      <section className="owner-highlight-grid" style={{ marginBottom: 0 }}>
        <div
          className="card highlight-card emerald-highlight"
          style={{ marginBottom: 0 }}
        >
          <div className="highlight-icon emerald-bg">
            <IndianRupee size={22} />
          </div>
          <div>
            <span className="small-label">TODAY&apos;S REVENUE ({todayISO})</span>
            <p className="highlight-amount emerald">
              ₹{todayRevenue.toFixed(2)}
            </p>
          </div>
        </div>

        <div
          className="card highlight-card indigo-highlight"
          style={{ marginBottom: 0 }}
        >
          <div className="highlight-icon indigo-bg">
            <TrendingUp size={22} />
          </div>
          <div>
            <span className="small-label">OVERALL TOTAL REVENUE</span>
            <p className="highlight-amount indigo">
              ₹{allTimeRevenue.toFixed(2)}
            </p>
          </div>
        </div>
      </section>
      {/* KPI SUMMARY CARDS */}
      <section className="kpi-grid" style={{ marginBottom: 0 }}>
        <div className="card kpi-card" style={{ marginBottom: 0 }}>
          <div className="kpi-icon-wrap indigo-bg">
            <TrendingUp size={20} />
          </div>
          <div>
            <p className="small-label">FILTERED REVENUE</p>
            <p className="kpi-value indigo">₹{filteredRevenue.toFixed(2)}</p>
          </div>
        </div>

        <div className="card kpi-card" style={{ marginBottom: 0 }}>
          <div className="kpi-icon-wrap slate-bg">
            <Receipt size={20} />
          </div>
          <div>
            <p className="small-label">TOTAL BILLS</p>
            <p className="kpi-value">{totalBills}</p>
          </div>
        </div>

        <div className="card kpi-card" style={{ marginBottom: 0 }}>
          <div className="kpi-icon-wrap amber-bg">
            <Package size={20} />
          </div>
          <div>
            <p className="small-label">TAKE HOME ORDERS</p>
            <p className="kpi-value">{takeHomeCount}</p>
          </div>
        </div>

        <div className="card excel-card" style={{ marginBottom: 0 }}>
          <div>
            <p className="small-label">EXPORT REPORT</p>
            <p className="bold-text">Excel (.csv)</p>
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
      </section>

      {/* SALES GROWTH TREND GRAPH */}
      <section className="card trading-chart-card" style={{ marginBottom: 0 }}>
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
                <linearGradient id="tradingAreaGrad" x1="0" y1="0" x2="0" y2="1">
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
                      fontWeight="600"
                      fill="#065f46"
                    >
                      ₹{Math.round(pt.amount)}
                    </text>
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
                    fill="#94a3b8"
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
      </section>

      {/* TRANSACTIONS TABLE & SEARCH BAR */}
      <section className="card no-padding" style={{ marginBottom: 0 }}>
        <div
          className="table-header-bar"
          style={{ flexWrap: 'wrap', gap: '10px' }}
        >
          <h3>Transactions ({filteredSales.length})</h3>
          <div style={{ position: 'relative', minWidth: '210px', flex: '0 1 260px' }}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#64748b',
              }}
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search Bill #, Name, Phone..."
              className="input-field"
              style={{ paddingLeft: '32px', height: '36px', fontSize: '13px' }}
            />
          </div>
        </div>

        {filteredSales.length === 0 ? (
          <div className="empty-history-state">
            <Calendar size={36} className="muted-icon" />
            <p className="bold-text">No sales found for this selection</p>
            <p className="muted-text">
              Try choosing another date, month, or click &quot;All History&quot;.
            </p>
          </div>
        ) : (
          <>
            <div className="table-responsive desktop-table-view">
              <table className="sales-table">
                <thead>
                  <tr>
                    <th>Bill #</th>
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
                            s.orderType === 'Take Home'
                              ? 'pill-amber'
                              : 'pill-indigo'
                          }`}
                        >
                          {s.orderType}
                        </span>
                      </td>
                      <td>{s.payment}</td>
                      <td className="items-summary-cell">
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
                    <span className="bill-id-cell">Bill #{s.id}</span>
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
                        s.orderType === 'Take Home'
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