import React, { useState, useMemo } from 'react';
import { Download, Calendar, Filter, RotateCcw, TrendingUp, Receipt, Package } from 'lucide-react';

export default function HistoryPage({ sales }) {
  // Filter states: 'today' | 'month' | 'dateRange' | 'all'
  const [filterMode, setFilterMode] = useState('all');

  const todayISO = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
  const currentMonthISO = todayISO.slice(0, 7); // YYYY-MM

  const [selectedMonth, setSelectedMonth] = useState(currentMonthISO);
  const [fromDate, setFromDate] = useState(todayISO);
  const [toDate, setToDate] = useState(todayISO);

  // Helper to normalize older date formats ("16 Dec 2026") or ISO ("2026-12-16") to YYYY-MM-DD
  const normalizeDate = (dateStr) => {
    if (!dateStr) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
    const parsed = new Date(dateStr);
    if (!isNaN(parsed.getTime())) {
      const y = parsed.getFullYear();
      const m = String(parsed.getMonth() + 1).padStart(2, '0');
      const d = String(parsed.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
    return dateStr;
  };

  // Filtered sales list based on selected filter mode
  const filteredSales = useMemo(() => {
    return sales.filter((s) => {
      const iso = normalizeDate(s.isoDate || s.date);
      if (filterMode === 'today') {
        return iso === todayISO;
      }
      if (filterMode === 'month') {
        return iso.startsWith(selectedMonth);
      }
      if (filterMode === 'dateRange') {
        if (fromDate && iso < fromDate) return false;
        if (toDate && iso > toDate) return false;
        return true;
      }
      return true; // 'all'
    });
  }, [sales, filterMode, todayISO, selectedMonth, fromDate, toDate]);

  // Dynamic KPIs based on filteredSales
  const totalRevenue = filteredSales.reduce((sum, s) => sum + s.total, 0);
  const totalBills = filteredSales.length;
  const takeHomeCount = filteredSales.filter((s) => s.orderType === 'Take Home').length;

  const getActiveFilterLabel = () => {
    if (filterMode === 'today') return `Today (${todayISO})`;
    if (filterMode === 'month') return `Month: ${selectedMonth}`;
    if (filterMode === 'dateRange') return `${fromDate} to ${toDate}`;
    return 'All Time Records';
  };

  return (
    <main className="main-container medium-container">
      {/* FILTER CONTROL BAR */}
      <section className="card filter-panel">
        <div className="filter-top-row">
          <div className="filter-title-box">
            <Filter size={18} className="indigo-icon" />
            <div>
              <h2 className="card-heading">Sales Analytics & History</h2>
              <p className="muted-text">Showing: <strong>{getActiveFilterLabel()}</strong></p>
            </div>
          </div>

          {/* Quick Preset Buttons */}
          <div className="preset-btn-group">
            <button
              type="button"
              onClick={() => setFilterMode('today')}
              className={`filter-pill-btn ${filterMode === 'today' ? 'active' : ''}`}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('month')}
              className={`filter-pill-btn ${filterMode === 'month' ? 'active' : ''}`}
            >
              By Month
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('dateRange')}
              className={`filter-pill-btn ${filterMode === 'dateRange' ? 'active' : ''}`}
            >
              Date Range
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`filter-pill-btn ${filterMode === 'all' ? 'active' : ''}`}
            >
              <RotateCcw size={13} />
              All History
            </button>
          </div>
        </div>

        {/* Dynamic Inputs for Month or Date Range */}
        {filterMode === 'month' && (
          <div className="filter-inputs-bar">
            <div className="filter-input-group">
              <label className="small-label">SELECT MONTH & YEAR</label>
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

      {/* KPI SUMMARY CARDS */}
      <section className="kpi-grid">
        <div className="card kpi-card">
          <div className="kpi-icon-wrap indigo-bg">
            <TrendingUp size={20} />
          </div>
          <div>
            <p className="small-label">FILTERED REVENUE</p>
            <p className="kpi-value indigo">₹{totalRevenue.toFixed(2)}</p>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-icon-wrap slate-bg">
            <Receipt size={20} />
          </div>
          <div>
            <p className="small-label">TOTAL BILLS</p>
            <p className="kpi-value">{totalBills}</p>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-icon-wrap amber-bg">
            <Package size={20} />
          </div>
          <div>
            <p className="small-label">TAKE HOME ORDERS</p>
            <p className="kpi-value">{takeHomeCount}</p>
          </div>
        </div>

        <div className="card excel-card">
          <div>
            <p className="small-label">EXPORT REPORT</p>
            <p className="bold-text">Excel (.xlsx)</p>
          </div>
          <button
            onClick={() =>
              alert(`Exporting ${filteredSales.length} filtered bills (${getActiveFilterLabel()}) to Excel!`)
            }
            className="btn-emerald"
          >
            <Download size={16} />
            Download
          </button>
        </div>
      </section>

      {/* TRANSACTIONS TABLE (Desktop/Tablet) & CARD LIST (Mobile) */}
      <section className="card no-padding">
        <div className="table-header-bar">
          <h3>Transactions ({filteredSales.length})</h3>
          <span className="muted-text">{getActiveFilterLabel()}</span>
        </div>

        {filteredSales.length === 0 ? (
          <div className="empty-history-state">
            <Calendar size={36} className="muted-icon" />
            <p className="bold-text">No sales found for this selection</p>
            <p className="muted-text">Try choosing another date, month, or click "All History".</p>
          </div>
        ) : (
          <>
            {/* Desktop & Tablet View */}
            <div className="table-responsive desktop-table-view">
              <table className="sales-table">
                <thead>
                  <tr>
                    <th>Bill #</th>
                    <th>Date & Time</th>
                    <th>Customer</th>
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
                      <td>
                        <span
                          className={`pill-badge ${
                            s.orderType === 'Take Home' ? 'pill-amber' : 'pill-indigo'
                          }`}
                        >
                          {s.orderType}
                        </span>
                      </td>
                      <td>{s.payment}</td>
                      <td className="items-summary-cell">
                        {s.items.map((i) => `${i.name} × ${i.qty}`).join(', ')}
                      </td>
                      <td className="text-right bold-text">₹{s.total.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card View (No Horizontal Scrolling Needed!) */}
            <div className="mobile-sales-cards">
              {filteredSales.map((s) => (
                <div key={s.id} className="mobile-sale-item">
                  <div className="mobile-sale-top">
                    <span className="bill-id-cell">Bill #{s.id}</span>
                    <span className="mobile-sale-total">₹{s.total.toFixed(2)}</span>
                  </div>
                  <div className="mobile-sale-meta">
                    <span>{s.customer}</span>
                    <span>•</span>
                    <span>{s.date} ({s.time})</span>
                  </div>
                  <p className="mobile-sale-items">
                    {s.items.map((i) => `${i.name} × ${i.qty}`).join(', ')}
                  </p>
                  <div className="mobile-sale-badges">
                    <span
                      className={`pill-badge ${
                        s.orderType === 'Take Home' ? 'pill-amber' : 'pill-indigo'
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


