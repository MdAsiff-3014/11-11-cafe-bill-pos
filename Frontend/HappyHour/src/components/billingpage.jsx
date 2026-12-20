import React, { useState } from 'react';
import { Search, Plus, Minus, Utensils, Package, Printer } from 'lucide-react';

export default function BillingPage({
  dishes,
  cart,
  addToCart,
  updateQty,
  clearCart,
  billNumber,
  onGenerateBills,
}) {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderType, setOrderType] = useState('Dining'); // Dining | Take Home
  const [paymentType, setPaymentType] = useState('Cash');

  const PACKING_FEE = 15;
  const itemsSubtotal = cart.reduce((acc, item) => acc + item.rate * item.qty, 0);
  const packingCharge =
    orderType === 'Take Home' && cart.length > 0 ? PACKING_FEE : 0;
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
      orderType,
      packingCharge,
      paymentType,
      subtotal: itemsSubtotal,
      total: grandTotal,
    });
    setCustomerName('');
    setCustomerPhone('');
    setOrderType('Dining');
  };

  return (
    <main className="main-container billing-grid">
      {/* LEFT: MENU SECTION */}
      <section className="menu-section">
        <div className="card search-card">
          <div className="search-box">
            <Search size={16} className="search-icon" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dishes by name..."
              className="input-field search-input"
            />
          </div>

          <div className="category-tabs">
            {['All', 'Snacks', 'Beverages', 'Main Course'].map((cat) => (
              <button
                key={cat}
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
                  position: 'relative',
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
                      backgroundColor: '#dc2626',
                      color: '#ffffff',
                      fontSize: '0.65rem',
                      fontWeight: 700,
                      padding: '2px 7px',
                      borderRadius: '999px',
                      letterSpacing: '0.03em',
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
              <span className="section-tag">CURRENT ORDER</span>
              <h2 className="bill-title">Bill #{billNumber}</h2>
            </div>
            <span className="items-count-badge">
              {cart.reduce((s, i) => s + i.qty, 0)} Items
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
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
          </div>

          <div className="cart-list">
            {cart.length === 0 ? (
              <div className="empty-cart">
                Tap any dish on the left to add to bill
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
                      onClick={() => updateQty(item.id, -1)}
                      className="qty-btn"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="qty-value">{item.qty}</span>
                    <button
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

          {/* DINING VS TAKE HOME (+₹15) */}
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
                onClick={() => setOrderType('Take Home')}
                className={`toggle-btn ${
                  orderType === 'Take Home' ? 'active-amber' : ''
                }`}
              >
                <Package size={16} />
                Take Home (+₹15)
              </button>
            </div>
          </div>

          {/* PAYMENT MODE */}
          <div>
            <label className="small-label">PAYMENT MODE</label>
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
            {orderType === 'Take Home' && cart.length > 0 && (
              <div className="total-row packing">
                <span>Take Home Packing Charge</span>
                <span>+ ₹15.00</span>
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
              onClick={handleSaveClick}
              disabled={cart.length === 0}
              className="btn-primary flex-1"
            >
              <Printer size={16} />
              Save & Print 2 Bills
            </button>
            <button onClick={clearCart} className="btn-clear">
              Clear
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}