import React, { useState } from "react";
import { Printer, Usb, X, CheckCircle2 } from "lucide-react";
import { printDualReceiptUSB } from "./thermalPrinter";
import "./DualReceiptPrint.css";

// Smart helper to extract qty, unitPrice, and lineTotal regardless of field name
function getItemPricing(item) {
  const qty = Number(item.quantity ?? item.qty ?? 1) || 1;
  let unitPrice = Number(
    item.rate ??
      item.price ??
      item.unitPrice ??
      item.sellingPrice ??
      item.itemPrice ??
      item.amount ??
      0
  );
  let lineTotal = Number(
    item.total ?? item.totalPrice ?? item.subtotal ?? item.lineTotal ?? 0
  );

  if (unitPrice === 0 && lineTotal > 0) {
    unitPrice = lineTotal / qty;
  }
  if (lineTotal === 0 && unitPrice > 0) {
    lineTotal = unitPrice * qty;
  }

  return { qty, unitPrice, lineTotal };
}

const DualReceiptModal = ({ isOpen, onClose, orderData }) => {
  const [printing, setPrinting] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  if (!isOpen || !orderData) return null;

  const items = orderData.items || [];
  const billNo = orderData.billNumber || orderData.orderNumber || "01";
  const packingCharge = Number(orderData.packingCharge || 0);

  const itemsSum = items.reduce(
    (sum, item) => sum + getItemPricing(item).lineTotal,
    0
  );
  const totalAmount = Number(
    orderData.totalAmount ?? orderData.total ?? itemsSum + packingCharge
  ).toFixed(2);

  const formattedDate = orderData.date || new Date().toLocaleString("en-IN");

  // 1. Primary: Direct USB ESC/POS Print with Guaranteed Hardware Auto-Cut
  const handleDirectUSBPrint = async (mode = "BOTH") => {
    setPrinting(true);
    setStatusMsg("");
    try {
      await printDualReceiptUSB(orderData, {
        printCustomer: mode === "BOTH" || mode === "CUSTOMER",
        printKOT: mode === "BOTH" || mode === "KOT",
      });
      setStatusMsg("Printed & Auto-Cut Done!");
    } catch (err) {
      console.error("USB Print Error:", err);
      setStatusMsg("USB not selected — opening driver print...");
      setTimeout(() => window.print(), 300);
    } finally {
      setPrinting(false);
    }
  };

  // 2. Fallback: Browser / Windows Driver Print
  const handleBrowserPrint = () => {
    window.print();
  };

  return (
    <div className="receipt-modal-overlay">
      <div className="receipt-modal-box">
        {/* Top Action Bar (Hidden during print) */}
        <div className="receipt-modal-actions no-print">
          <div className="action-left">
            <h3>Print Receipt &amp; KOT</h3>
            {statusMsg && (
              <span className="print-status-badge">
                <CheckCircle2 size={14} /> {statusMsg}
              </span>
            )}
          </div>

          <div className="action-buttons">
            <button
              className="btn-usb-print"
              onClick={() => handleDirectUSBPrint("BOTH")}
              disabled={printing}
            >
              <Usb size={16} />
              {printing ? "Printing..." : "Direct USB Print (Auto-Cut)"}
            </button>

            <button
              className="btn-secondary-print"
              onClick={() => handleDirectUSBPrint("CUSTOMER")}
              disabled={printing}
            >
              Bill Only
            </button>

            <button
              className="btn-secondary-print"
              onClick={handleBrowserPrint}
              title="Fallback Windows Driver Print"
            >
              <Printer size={16} /> Driver Print
            </button>

            <button className="btn-close-modal" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Printable Area (80mm Roll / 72mm Printable Width) */}
        <div className="receipt-preview-scroll">
          {/* RECEIPT 1: CUSTOMER BILL */}
          <div className="thermal-receipt-sheet">
            <div className="receipt-header">
              <h2 className="cafe-title">11:11 CAFE</h2>
              <p className="cafe-subtitle">Thank you for visiting!</p>
            </div>

            <div className="receipt-divider" />

            <div className="receipt-meta">
              <span>Bill No: #{billNo}</span>
              <span>{formattedDate}</span>
            </div>
            {(orderData.tableNumber || orderData.orderType) && (
              <div className="receipt-meta">
                {orderData.tableNumber && (
                  <span>Table: {orderData.tableNumber}</span>
                )}
                {orderData.orderType && (
                  <span>Type: {orderData.orderType}</span>
                )}
              </div>
            )}

            <div className="receipt-divider" />

            <table className="receipt-table">
              <thead>
                <tr>
                  <th className="col-item">Item</th>
                  <th className="col-qty">Qty</th>
                  <th className="col-rate">Rate</th>
                  <th className="col-amt">Amt</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => {
                  const { qty, unitPrice, lineTotal } = getItemPricing(item);
                  return (
                    <tr key={idx}>
                      <td className="col-item">
                        {item.name || item.dishName || item.title}
                      </td>
                      <td className="col-qty">{qty}</td>
                      <td className="col-rate">{unitPrice.toFixed(0)}</td>
                      <td className="col-amt">{lineTotal.toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="receipt-divider" />

            {packingCharge > 0 && (
              <>
                <div className="receipt-meta">
                  <span>Packing Charge</span>
                  <span>₹{packingCharge.toFixed(2)}</span>
                </div>
                <div className="receipt-divider" />
              </>
            )}

            <div className="receipt-grand-total">
              <span>TOTAL</span>
              <span>₹{totalAmount}</span>
            </div>

            <div className="receipt-divider" />
            <p className="receipt-footer">Visit Again!</p>
          </div>

          {/* RECEIPT 2: KITCHEN ORDER TICKET (KOT) */}
          <div className="thermal-receipt-sheet kot-sheet">
            <div className="receipt-header">
              <h2 className="cafe-title">KITCHEN ORDER (KOT)</h2>
            </div>

            <div className="receipt-divider" />

            <div className="receipt-meta">
              <span>Order: #{billNo}</span>
              <span>
                {new Date().toLocaleTimeString("en-IN", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>
            {(orderData.tableNumber || orderData.orderType) && (
              <div className="receipt-meta bold-text">
                {orderData.tableNumber && (
                  <span>Table: {orderData.tableNumber}</span>
                )}
                {orderData.orderType && (
                  <span>Type: {orderData.orderType}</span>
                )}
              </div>
            )}

            <div className="receipt-divider" />

            <table className="receipt-table">
              <thead>
                <tr>
                  <th className="col-item">Dish Name</th>
                  <th className="col-qty">Qty</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => {
                  const qty = Number(item.quantity ?? item.qty ?? 1) || 1;
                  return (
                    <tr key={idx}>
                      <td className="col-item">
                        {item.name || item.dishName || item.title}
                      </td>
                      <td className="col-qty bold-text">x{qty}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="receipt-divider" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default DualReceiptModal;