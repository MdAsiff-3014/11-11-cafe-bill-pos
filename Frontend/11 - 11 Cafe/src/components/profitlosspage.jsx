import React, { useState, useEffect, useMemo } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Printer,
  Filter,
  RotateCcw,
  Trash2,
  PlusCircle,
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

  // Quick Add Expense states inside P&L
  const [expItem, setExpItem] = useState('');
  const [expQty, setExpQty] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [savingExp, setSavingExp] = useState(false);

  const normalizeDate = (dateStr) => {
    if (!dateStr) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
    const parsed = new Date(dateStr);
    if (!isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    }
    return dateStr;
  };

  // Load expenses from backend (with localStorage fallback synced with BillingPage)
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

      // Fallback cache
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

  // Add Expense from P&L Page
  const handleAddExpense = async (e) => {
    e.preventDefault();
    const cleanItem = expItem.trim();
    const cleanQty = expQty.trim() || '1';
    const numAmount = parseFloat(expAmount);

    if (!cleanItem || isNaN(numAmount) || numAmount <= 0 || savingExp) {
      alert('Please enter a valid expense item and amount.');
      return;
    }

    const currentIST = getTodayIST();
    const payload = {
      item: cleanItem,
      qty: cleanQty,
      amount: numAmount,
      isoDate: currentIST,
      time: new Date().toLocaleTimeString('en-GB', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setSavingExp(true);
    try {
      const headers = {
        'Content-Type': 'application/json',
        ...(accessPassword ? { 'x-access-password': accessPassword } : {}),
      };
      const res = await fetch(`${API_BASE}/expenses`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });

      let savedEntry = { ...payload, id: `local-${Date.now()}` };
      if (res.ok) {
        const saved = await res.json();
        savedEntry = {
          ...payload,
          ...saved,
          qty: saved.qty || cleanQty,
          id: saved._id || saved.id || Date.now(),
        };
      }

      const updated = [savedEntry, ...expenses];
      setExpenses(updated);
      localStorage.setItem('cafe1111ExpensesCache', JSON.stringify(updated));
      if (currentIST === todayISO) {
        const todayOnly = updated.filter(
          (x) => normalizeDate(x.isoDate || x.date) === todayISO
        );
        localStorage.setItem(
          `cafe1111DailyExp_${todayISO}`,
          JSON.stringify(todayOnly)
        );
      }

      setExpItem('');
      setExpQty('');
      setExpAmount('');
    } catch (err) {
      console.error('Save P&L expense error:', err);
      alert('Failed to save expense. Please try again.');
    } finally {
      setSavingExp(false);
    }
  };

  // Delete Expense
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
    () =>
      filteredSales.reduce((sum, s) => sum + (Number(s.total) || 0), 0),
    [filteredSales]
  );

  const totalExpense = useMemo(
    () =>
      filteredExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0),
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

  // Dedicated P&L Print Trigger (Fixes blank print issue)
  const handlePrintPnL = () => {
    document.body.classList.remove('print-thermal-mode');
    document.body.classList.add('print-pnl-mode');
    window.print();
    setTimeout(() => {
      document.body.classList.remove('print-pnl-mode');
    }, 1000);
  };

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
                Expenses Synced Live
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
                onClick={() => setFilterMode(tab.id)}
                className={`filter-pill-btn ${
                  filterMode === tab.id ? 'active' : ''
                }`}
              >
                {tab.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setFilterMode('all')}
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

      {/* 3. TWO-COLUMN: LEFT EXPENSES LEDGER + RIGHT PRINTABLE NIGHT SLIP */}
      <section className="pnl-two-col">
        {/* LEFT COLUMN: EXPENSE ENTRY & TABLE */}
        <div className="card no-padding">
          <div className="table-header-bar">
            <h3>Cafe Expenses ({filteredExpenses.length})</h3>
          </div>

          {/* Quick Add Expense Form */}
          <form
            onSubmit={handleAddExpense}
            style={{
              padding: '14px 16px',
              borderBottom: '1.5px solid var(--border-subtle)',
              display: 'grid',
              gridTemplateColumns: '1.6fr 0.8fr 1fr auto',
              gap: '8px',
            }}
          >
            <input
              type="text"
              value={expItem}
              onChange={(e) => setExpItem(e.target.value)}
              placeholder="Expense Item (e.g. Milk)"
              className="input-field"
              required
            />
            <input
              type="text"
              value={expQty}
              onChange={(e) => setExpQty(e.target.value)}
              placeholder="Qty"
              className="input-field"
            />
            <input
              type="number"
              min="1"
              step="0.01"
              value={expAmount}
              onChange={(e) => setExpAmount(e.target.value)}
              placeholder="Amount ₹"
              className="input-field"
              required
            />
            <button type="submit" disabled={savingExp} className="btn-primary">
              <PlusCircle size={16} />
              {savingExp ? '...' : 'Add'}
            </button>
          </form>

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