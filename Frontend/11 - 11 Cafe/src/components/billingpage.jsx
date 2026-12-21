import React, { useState, useEffect } from 'react';
import {
  Search,
  Plus,
  Minus,
  Utensils,
  Package,
  Printer,
  Wallet,
  X,
  PlusCircle,
} from 'lucide-react';

const DEFAULT_API = 'https://happy-hour-backend-tzhy.onrender.com/api';

const getTodayIST = () =>
  new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

export default function BillingPage({
  dishes,
  cart,
  addToCart,
  updateQty,
  clearCart,
  billNumber,
  onGenerateBills,
  apiBase,
  accessPassword,
}) {
  const RAW_API = (
    apiBase ||
    import.meta.env.VITE_API_URL ||
    DEFAULT_API
  ).replace(/\/+$/, '');
  const API_BASE = RAW_API.endsWith('/api') ? RAW_API : `${RAW_API}/api`;

  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [orderType, setOrderType] = useState('Dining');
  const [paymentType, setPaymentType] = useState('Cash');

  // Today's Expense Pop-up States (Resets automatically at 12:00 AM IST)
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [todayDateIST, setTodayDateIST] = useState(getTodayIST);
  const [todayExpenses, setTodayExpenses] = useState([]);
  const [expItem, setExpItem] = useState('');
  const [expQty, setExpQty] = useState('');
  const [expPrice, setExpPrice] = useState('');
  const [savingExp, setSavingExp] = useState(false);

  // Auto-reset daily expenses at 12:00 AM IST
  useEffect(() => {
    const timer = setInterval(() => {
      const currentIST = getTodayIST();
      if (currentIST !== todayDateIST) {
        setTodayDateIST(currentIST);
        setTodayExpenses([]);
      }
    }, 30000);
    return () => clearInterval(timer);
  }, [todayDateIST]);

  // Load expenses for today's date
  useEffect(() => {
    const loadTodayExpenses = async () => {
      try {
        const headers = accessPassword
          ? { 'x-access-password': accessPassword }
          : {};
        const res = await fetch(`${API_BASE}/expenses`, { headers });
        if (res.ok) {
          const data = await res.json();
          const onlyToday = (Array.isArray(data) ? data : [])
            .filter((e) => (e.isoDate || e.date) === todayDateIST)
            .map((e) => ({ ...e, id: e._id || e.id }));
          setTodayExpenses(onlyToday);
          localStorage.setItem(
            `cafe1111DailyExp_${todayDateIST}`,
            JSON.stringify(onlyToday)
          );
          return;
        }
      } catch (err) {
        console.error('Fetch today expenses error:', err);
      }

      const cached = localStorage.getItem(`cafe1111DailyExp_${todayDateIST}`);
      if (cached) {
        try {
          setTodayExpenses(JSON.parse(cached));
        } catch {
          setTodayExpenses([]);
        }
      } else {
        setTodayExpenses([]);
      }
    };

    loadTodayExpenses();
  }, [API_BASE, accessPassword, todayDateIST]);

  const handleAddTodayExpense = async (e) => {
    e.preventDefault();
    const cleanItem = expItem.trim();
    const cleanQty = expQty.trim() || '1';
    const numPrice = parseFloat(expPrice);

    if (!cleanItem || isNaN(numPrice) || numPrice <= 0 || savingExp) {
      alert('Please enter a valid item name and price.');
      return;
    }

    const currentIST = getTodayIST();
    const payload = {
      item: cleanItem,
      qty: cleanQty,
      amount: numPrice,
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

      const baseList = currentIST === todayDateIST ? todayExpenses : [];
      const updated = [savedEntry, ...baseList];
      setTodayDateIST(currentIST);
      setTodayExpenses(updated);
      localStorage.setItem(
        `cafe1111DailyExp_${currentIST}`,
        JSON.stringify(updated)
      );

      const allCached = JSON.parse(
        localStorage.getItem('cafe1111ExpensesCache') || '[]'
      );
      localStorage.setItem(
        'cafe1111ExpensesCache',
        JSON.stringify([savedEntry, ...allCached])
      );

      setExpItem('');
      setExpQty('');
      setExpPrice('');
    } catch (err) {
      console.error('Save expense error:', err);
      alert('Failed to save expense. Please try again.');
    } finally {
      setSavingExp(false);
    }
  };

  const todayTotalExpense = todayExpenses.reduce(
    (sum, item) => sum + (Number(item.amount) || 0),
    0
  );

  // ₹5 Takeaway charge per item quantity
  const TAKEAWAY_FEE_PER_ITEM = 5;
  const totalItemsQty = cart.reduce((acc, item) => acc + item.qty, 0);
  const itemsSubtotal = cart.reduce(
    (acc, item) => acc + item.rate * item.qty,
    0
  );
  const packingCharge =
    orderType === 'Takeaway' && totalItemsQty > 0
      ? totalItemsQty * TAKEAWAY_FEE_PER_ITEM
      : 0;
  const grandTotal = itemsSubtotal + packingCharge;

  const filteredDishes = dishes.filter((d) => {
    const matchesSearch = d.name.toLowerCase().includes(search.toLowerCase());
    const matchesCat =
      activeCategory === 'All' || d.category === activeCategory;
    return matchesSearch && matchesCat;
  });

  const handleSaveClick = () => {
    if (cart.length === 0) return;
    onGenerateBills({
      customerName: customerName.trim() || 'Walk-in Customer',
      customerPhone: customerPhone.trim(),
      specialInstructions: specialInstructions.trim(),
      orderType,
      packingCharge,
      paymentType,
      subtotal: itemsSubtotal,
      total: grandTotal,
    });
    setCustomerName('');
    setCustomerPhone('');
    setSpecialInstructions('');
    setOrderType('Dining');
  };

  return (
    <main className="main-container billing-grid">
      {/* LEFT: MENU SECTION */}
      <section className="menu-section">
        <div className="card">
          <div className="billing-toolbar">
            <div className="search-box">
              <Search size={16} className="search-icon" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search menu items..."
                className="input-field search-input"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowExpenseModal(true)}
              className="daily-expense-trigger-btn"
            >
              <Wallet size={16} />
              Today&apos;s Expenses (₹{todayTotalExpense.toFixed(0)})
            </button>
          </div>

          <div className="category-tabs">
            {['All', 'Snacks', 'Beverages', 'Main Course'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`cat-tab ${activeCategory === cat ? 'active' : ''}`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="dishes-grid">
          {filteredDishes.map((dish) => {
            const dishId = dish._id || dish.id;
            const inCart = cart.find((c) => (c._id || c.id) === dishId);
            const dishImage = dish.image || dish.img;
            const isAvailable = dish.inStock !== false;

            return (
              <button
                key={dishId}
                type="button"
                disabled={!isAvailable}
                onClick={() => {
                  if (isAvailable) addToCart(dish);
                }}
                className={`dish-card ${inCart ? 'in-cart' : ''}`}
                style={{
                  opacity: isAvailable ? 1 : 0.55,
                  cursor: isAvailable ? 'pointer' : 'not-allowed',
                  filter: isAvailable ? 'none' : 'grayscale(75%)',
                }}
              >
                {!isAvailable && (
                  <span
                    style={{
                      position: 'absolute',
                      top: '8px',
                      right: '8px',
                      backgroundColor: '#be123c',
                      color: '#ffffff',
                      fontSize: '10px',
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: '999px',
                      zIndex: 2,
                    }}
                  >
                    OUT OF STOCK
                  </span>
                )}

                {isAvailable && inCart && (
                  <span className="cart-badge">{inCart.qty}</span>
                )}

                {dishImage ? (
                  <img src={dishImage} alt={dish.name} className="dish-img" />
                ) : (
                  <div className="dish-placeholder">
                    {dish.name.charAt(0).toUpperCase()}
                  </div>
                )}

                <div>
                  <h3
                    className="dish-name"
                    style={{
                      textDecoration: isAvailable ? 'none' : 'line-through',
                    }}
                  >
                    {dish.name}
                  </h3>
                  <p className="dish-price">₹{dish.rate.toFixed(2)}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* RIGHT: CURRENT BILL SECTION */}
      <section className="bill-section">
        <div className="card bill-card">
          <div className="bill-header">
            <div>
              <span className="section-tag">11:11 CAFE · ORDER</span>
              <h2 className="bill-title">Order #{billNumber}</h2>
            </div>
            <span className="items-count-badge">{totalItemsQty} Items</span>
          </div>

          <div className="form-stack">
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Customer Name (Optional)"
              className="input-field"
            />
            <input
              type="tel"
              maxLength={15}
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="Customer Phone Number (Optional)"
              className="input-field"
            />
            <input
              type="text"
              value={specialInstructions}
              onChange={(e) => setSpecialInstructions(e.target.value)}
              placeholder="Kitchen Note / Special Instructions (Optional)"
              className="input-field"
            />
          </div>

          <div className="cart-list">
            {cart.length === 0 ? (
              <div className="empty-cart">
                Tap any item on the left to add to order
              </div>
            ) : (
              cart.map((item) => (
                <div key={item._id || item.id} className="cart-item">
                  <div className="cart-item-info">
                    <p className="cart-item-name">{item.name}</p>
                    <p className="cart-item-rate">₹{item.rate} each</p>
                  </div>

                  <div className="qty-controls">
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, -1)}
                      className="qty-btn"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="qty-value">{item.qty}</span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, 1)}
                      className="qty-btn plus"
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  <div className="cart-item-total">₹{item.rate * item.qty}</div>
                </div>
              ))
            )}
          </div>

          {/* DINING VS TAKEAWAY (+₹5/item) */}
          <div className="order-type-box">
            <label className="small-label">ORDER TYPE</label>
            <div className="grid-2">
              <button
                type="button"
                onClick={() => setOrderType('Dining')}
                className={`toggle-btn ${
                  orderType === 'Dining' ? 'active-indigo' : ''
                }`}
              >
                <Utensils size={16} />
                Dining (₹0)
              </button>
              <button
                type="button"
                onClick={() => setOrderType('Takeaway')}
                className={`toggle-btn ${
                  orderType === 'Takeaway' ? 'active-amber' : ''
                }`}
              >
                <Package size={16} />
                Takeaway (+₹5/item)
              </button>
            </div>
          </div>

          {/* PAYMENT MODE */}
          <div>
            <label className="small-label">PAYMENT METHOD</label>
            <div className="grid-3">
              {['Cash', 'UPI', 'Card'].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setPaymentType(mode)}
                  className={`mode-btn ${paymentType === mode ? 'active' : ''}`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          {/* TOTALS */}
          <div className="totals-box">
            <div className="total-row">
              <span>Items Subtotal</span>
              <span>₹{itemsSubtotal.toFixed(2)}</span>
            </div>
            {orderType === 'Takeaway' && totalItemsQty > 0 && (
              <div className="total-row packing">
                <span>
                  Takeaway Charges ({totalItemsQty} × ₹{TAKEAWAY_FEE_PER_ITEM})
                </span>
                <span>+ ₹{packingCharge.toFixed(2)}</span>
              </div>
            )}
            <div className="grand-total-row">
              <span>Grand Total</span>
              <span className="grand-total-amount">
                ₹{grandTotal.toFixed(2)}
              </span>
            </div>
          </div>

          {/* ACTION BUTTONS */}
          <div className="bill-actions">
            <button
              type="button"
              onClick={handleSaveClick}
              disabled={cart.length === 0}
              className="btn-primary flex-1"
            >
              <Printer size={16} />
              Confirm &amp; Print Bills
            </button>
            <button type="button" onClick={clearCart} className="btn-clear">
              Clear
            </button>
          </div>
        </div>
      </section>

      {/* TODAY'S EXPENSES POP-UP MODAL (12:00 AM IST AUTO-RESET) */}
      {showExpenseModal && (
        <div
          className="modal-backdrop"
          onClick={() => setShowExpenseModal(false)}
        >
          <div
            className="modal-box"
            style={{ maxWidth: '500px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="receipt-modal-header">
              <div>
                <h3 className="card-heading">Today&apos;s Cafe Expenses</h3>
                <p className="muted-text">
                  Date: <strong>{todayDateIST}</strong> · Auto-resets at 12:00
                  AM
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowExpenseModal(false)}
                className="btn-close"
              >
                <X size={18} />
              </button>
            </div>

            {/* ENTRY FORM: ITEM, QTY, PRICE */}
            <form
              onSubmit={handleAddTodayExpense}
              className="form-stack"
              style={{ marginBottom: '14px' }}
            >
              <input
                type="text"
                value={expItem}
                onChange={(e) => setExpItem(e.target.value)}
                placeholder="Item (e.g. Milk, Coffee Beans)"
                className="input-field"
                required
              />
              <div className="grid-3">
                <input
                  type="text"
                  value={expQty}
                  onChange={(e) => setExpQty(e.target.value)}
                  placeholder="Qty (2L)"
                  className="input-field"
                />
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={expPrice}
                  onChange={(e) => setExpPrice(e.target.value)}
                  placeholder="Price ₹"
                  className="input-field"
                  required
                />
                <button
                  type="submit"
                  disabled={savingExp}
                  className="btn-primary"
                >
                  <PlusCircle size={16} />
                  {savingExp ? '...' : 'Add'}
                </button>
              </div>
            </form>

            {/* LIVE TABLE OF TODAY'S EXPENSES */}
            <div className="card no-padding">
              <div className="table-responsive">
                <table className="sales-table">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Qty</th>
                      <th className="text-right">Price (₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {todayExpenses.length === 0 ? (
                      <tr>
                        <td
                          colSpan={3}
                          className="muted-text"
                          style={{ textAlign: 'center', padding: '18px' }}
                        >
                          No expenses logged today yet.
                        </td>
                      </tr>
                    ) : (
                      todayExpenses.map((exp) => (
                        <tr key={exp.id}>
                          <td className="bold-text">{exp.item}</td>
                          <td className="muted-text">{exp.qty || '1'}</td>
                          <td
                            className="text-right bold-text"
                            style={{ color: '#be123c' }}
                          >
                            ₹{Number(exp.amount || 0).toFixed(2)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="pnl-receipt-total">
              <span>Today&apos;s Total Spent:</span>
              <span style={{ color: '#be123c' }}>
                ₹{todayTotalExpense.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}