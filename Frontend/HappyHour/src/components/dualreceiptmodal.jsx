import React from 'react';
import { CheckCircle2, X, Printer } from 'lucide-react';

export default function DualReceiptModal({ receipt, onClose }) {
  if (!receipt) return null;

  return (
    <div className="modal-backdrop">
      <div className="modal-box lg-modal">
        <div className="receipt-modal-header">
          <div className="success-title">
            <CheckCircle2 size={24} className="emerald-icon" />
            <h3>2 Bills Generated Successfully!</h3>
          </div>
          <button onClick={onClose} className="btn-close">
            <X size={20} />
          </button>
        </div>

        <div className="dual-bills-grid">
          {/* BILL 1: COUNTER / KITCHEN TOKEN (NO PRICES) */}
          <div
            className="receipt-paper dashed-border receipt-page-break"
            style={{ pageBreakAfter: 'always', breakAfter: 'page' }}
          >
            <div className="receipt-top-center dashed-bottom">
              <span className="token-tag">COUNTER / KITCHEN TOKEN</span>
              <h4>BILL #{receipt.id}</h4>
              <p className="receipt-meta">
                {receipt.date} · {receipt.time}
              </p>
              <div className="order-type-stamp">*** {receipt.orderType} ***</div>
            </div>

            <div className="receipt-items">
              <div className="receipt-col-head">
                <span>ITEM</span>
                <span>QTY</span>
              </div>
              {receipt.items.map((item, idx) => (
                <div key={idx} className="token-item-row">
                  <span>{item.name}</span>
                  <span className="qty-pill">× {item.qty}</span>
                </div>
              ))}
            </div>

            <div className="receipt-footer dashed-top">
              Total Items: {receipt.items.reduce((s, i) => s + i.qty, 0)} (No Price Token)
            </div>
          </div>

          {/* BILL 2: FULL CUSTOMER RECEIPT (HAPPY HOUR) */}
          <div className="receipt-paper solid-border">
            <div className="receipt-top-center solid-bottom">
              <h4 className="shop-receipt-name">HAPPY HOUR</h4>
              <p className="receipt-meta">Fresh Food & Beverages</p>
              <div className="receipt-meta-row">
                <span>Bill: #{receipt.id}</span>
                <span>{receipt.date}</span>
              </div>
              <div className="receipt-meta-row">
                <span>Customer: {receipt.customer}</span>
                <span>{receipt.time}</span>
              </div>
              {receipt.customerPhone && (
                <div className="receipt-meta-row">
                  <span>Phone: {receipt.customerPhone}</span>
                </div>
              )}
              <div className="receipt-mode-label">
                Mode: {receipt.orderType} ({receipt.payment})
              </div>
            </div>

            <div className="receipt-items">
              <div className="receipt-col-head">
                <span>ITEM</span>
                <span>AMOUNT</span>
              </div>
              {receipt.items.map((item, idx) => (
                <div key={idx} className="customer-item-row">
                  <span>
                    {item.name} × {item.qty}
                  </span>
                  <span className="bold-text">
                    ₹{(item.rate * item.qty).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            <div className="receipt-totals dashed-top">
              <div className="customer-item-row muted-text">
                <span>Subtotal</span>
                <span>₹{receipt.subtotal.toFixed(2)}</span>
              </div>
              {receipt.packingCharge > 0 && (
                <div className="customer-item-row amber-text">
                  <span>Take Home Packing</span>
                  <span>₹15.00</span>
                </div>
              )}
              <div className="receipt-grand-total">
                <span>GRAND TOTAL</span>
                <span>₹{receipt.total.toFixed(2)}</span>
              </div>
            </div>

            <p className="thank-you-text">Thank you for visiting Happy Hour!</p>
          </div>
        </div>

        <div className="receipt-modal-footer">
          <button onClick={() => window.print()} className="btn-primary">
            <Printer size={16} />
            Print Both Receipts
          </button>
          <button onClick={onClose} className="btn-secondary">
            Done
          </button>
        </div>
      </div>
    </div>
  );
}