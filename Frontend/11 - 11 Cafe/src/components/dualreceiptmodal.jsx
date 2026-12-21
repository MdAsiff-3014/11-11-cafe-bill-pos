import React, { useEffect, useState } from 'react';
import { CheckCircle2, X, Printer } from 'lucide-react';

// Optional: Place the client's logo file at frontend/public/1111-logo.png
const CAFE_LOGO_URL = '/1111-logo.png';
// Update with the client's actual GSTIN once provided
const CAFE_GSTIN = '33XXXXX1111X1Z5';

export default function DualReceiptModal({ receipt, onClose }) {
  const [logoError, setLogoError] = useState(false);

  // Automatically trigger dual print right after order confirmation
  useEffect(() => {
    if (!receipt) return;
    const timer = setTimeout(() => {
      window.print();
    }, 350);
    return () => clearTimeout(timer);
  }, [receipt]);

  if (!receipt) return null;

  const totalItemsCount = receipt.items.reduce((s, i) => s + i.qty, 0);
  const packingFee = Number(receipt.packingCharge || 0);
  const grandTotal = Number(receipt.total || 0);

  // Standard 5% Restaurant GST (2.5% CGST + 2.5% SGST) inclusive breakdown
  const baseTaxable = grandTotal / 1.05;
  const cgstAmount = baseTaxable * 0.025;
  const sgstAmount = baseTaxable * 0.025;

  return (
    <div className="modal-backdrop">
      <div className="modal-box lg-modal">
        <div className="receipt-modal-header">
          <div className="success-title">
            <CheckCircle2 size={24} className="emerald-icon" />
            <h3>Order #{receipt.id} Confirmed · Printing 2 Receipts</h3>
          </div>
          <button type="button" onClick={onClose} className="btn-close">
            <X size={20} />
          </button>
        </div>

        <div className="dual-bills-grid">
          {/* ================= PRINT 1 (TOP): CUSTOMER BILL (80MM) ================= */}
          <div
            className="receipt-paper solid-border customer-receipt-card receipt-page-break"
            style={{ pageBreakAfter: 'always', breakAfter: 'page' }}
          >
            <div className="receipt-top-center solid-bottom">
              {!logoError ? (
                <img
                  src={CAFE_LOGO_URL}
                  alt="11:11 Cafe Logo"
                  className="receipt-logo-img"
                  onError={() => setLogoError(true)}
                />
              ) : (
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    margin: '0 auto 6px',
                    borderRadius: '10px',
                    background: '#0f172a',
                    color: '#faf8f5',
                    fontWeight: 900,
                    fontSize: '14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  11:11
                </div>
              )}

              <h4 className="shop-receipt-name">11:11 CAFE</h4>
              <p className="receipt-meta">Specialty Coffee &amp; Kitchen</p>
              <p className="receipt-gst-line">GSTIN: {CAFE_GSTIN}</p>

              <div className="receipt-meta-row" style={{ marginTop: '8px' }}>
                <span>
                  <strong>Order:</strong> #{receipt.id}
                </span>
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
                Type: {receipt.orderType} · Paid via {receipt.payment}
              </div>
            </div>

            <div className="receipt-items">
              <div className="receipt-col-head">
                <span>ITEM × QTY</span>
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
                <span>Items Subtotal</span>
                <span>₹{Number(receipt.subtotal || 0).toFixed(2)}</span>
              </div>

              {packingFee > 0 && (
                <div className="customer-item-row amber-text">
                  <span>Takeaway Charges ({totalItemsCount} × ₹5)</span>
                  <span>+ ₹{packingFee.toFixed(2)}</span>
                </div>
              )}

              <div
                className="customer-item-row muted-text"
                style={{ fontSize: '11px' }}
              >
                <span>CGST (2.5% Incl.)</span>
                <span>₹{cgstAmount.toFixed(2)}</span>
              </div>
              <div
                className="customer-item-row muted-text"
                style={{ fontSize: '11px' }}
              >
                <span>SGST (2.5% Incl.)</span>
                <span>₹{sgstAmount.toFixed(2)}</span>
              </div>

              <div className="receipt-grand-total">
                <span>GRAND TOTAL</span>
                <span>₹{grandTotal.toFixed(2)}</span>
              </div>
            </div>

            <p className="thank-you-text">
              Thank you for visiting 11:11 Cafe!
              <br />
              Have a wonderful day.
            </p>
          </div>

          {/* ================= PRINT 2 (BOTTOM): COMPACT KITCHEN TICKET (KOT) ================= */}
          <div className="receipt-paper dashed-border kot-receipt-card">
            <div
              className="receipt-top-center dashed-bottom"
              style={{ paddingBottom: '6px', marginBottom: '6px' }}
            >
              <span className="token-tag">KITCHEN ORDER TICKET</span>
              <div
                style={{
                  fontWeight: 900,
                  fontSize: '14px',
                  marginTop: '4px',
                }}
              >
                11:11 CAFE · TOKEN #{receipt.id}
              </div>
              <p style={{ fontSize: '11px', marginTop: '2px' }}>
                {receipt.date} · {receipt.time}
              </p>
              <div className="order-type-stamp">
                {receipt.orderType.toUpperCase()}
              </div>
            </div>

            <div className="receipt-items">
              <div
                className="receipt-col-head"
                style={{ fontSize: '10.5px', marginBottom: '4px' }}
              >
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

            {receipt.specialInstructions && (
              <div className="kot-instructions-box">
                NOTE: {receipt.specialInstructions}
              </div>
            )}

            <div
              className="dashed-top"
              style={{
                marginTop: '6px',
                paddingTop: '5px',
                fontSize: '11px',
                fontWeight: 800,
                textAlign: 'center',
              }}
            >
              Total Qty: {totalItemsCount}
            </div>
          </div>
        </div>

        <div className="receipt-modal-footer">
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-primary"
          >
            <Printer size={16} />
            Reprint Both Receipts
          </button>
          <button type="button" onClick={onClose} className="btn-secondary">
            Done
          </button>
        </div>
      </div>
    </div>
  );
}