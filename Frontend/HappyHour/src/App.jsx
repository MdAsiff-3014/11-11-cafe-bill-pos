import React, { useState, useEffect } from 'react';
import './App.css';
import Login from './components/login';
import Navbar from './components/navbar';
import BillingPage from './components/billingpage';
import DishesPage from './components/dishespages';
import HistoryPage from './components/historypage';
import OwnerModal from './components/ownermodel';
import DualReceiptModal from './components/dualreceiptmodal';

const RAW_API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
const API_BASE = RAW_API_URL.endsWith('/api') ? RAW_API_URL : `${RAW_API_URL}/api`;

export default function App() {
  const [page, setPage] = useState(() => {
    return localStorage.getItem('happyHomeStaffAuth') === 'true'
      ? 'billing'
      : 'login';
  });

  const [dishes, setDishes] = useState([]);
  const [cart, setCart] = useState([]);
  const [billNumber, setBillNumber] = useState(1);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);

  const [ownerModalTarget, setOwnerModalTarget] = useState(null);
  const [dualReceiptData, setDualReceiptData] = useState(null);
  const [accessPassword, setAccessPassword] = useState('');

  // Backend-லிருந்து Dishes மற்றும் Sales டேட்டாவை எடுத்தல்
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const headers = accessPassword ? { 'x-access-password': accessPassword } : {};
        const [dishesRes, salesRes] = await Promise.all([
          fetch(`${API_BASE}/dishes`),
          fetch(`${API_BASE}/sales`, { headers }),
        ]);

        if (dishesRes.ok) {
          const dishesData = await dishesRes.json();
          setDishes(dishesData.map((d) => ({ ...d, id: d._id || d.id })));
        }

        if (salesRes.ok) {
          const salesData = await salesRes.json();
          const formattedSales = salesData.map((s) => ({
            ...s,
            id: s.billNumber || s.id || s._id,
          }));
          setSales(formattedSales);

          const maxBill = formattedSales.reduce(
            (max, s) =>
              typeof s.billNumber === 'number' && s.billNumber > max
                ? s.billNumber
                : max,
            0
          );
          setBillNumber(maxBill + 1);
        }
      } catch (err) {
        console.error('Backend API fetch error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchInitialData();
  }, [accessPassword]);

  const addToCart = (dish) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === dish.id);
      if (existing) {
        return prev.map((i) =>
          i.id === dish.id ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [...prev, { ...dish, qty: 1 }];
    });
  };

  const updateQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((i) =>
          i.id === id ? { ...i, qty: Math.max(0, i.qty + delta) } : i
        )
        .filter((i) => i.qty > 0)
    );
  };

  const handleGenerateBills = async ({
    customerName,
    customerPhone,
    orderType,
    packingCharge,
    paymentType,
    subtotal,
    total,
  }) => {
    const now = new Date();
    const isoDate = now.toISOString().split('T')[0]; // YYYY-MM-DD
    const dateStr = now.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const timeStr = now.toTimeString().slice(0, 5);

    const newSalePayload = {
      billNumber,
      isoDate,
      date: dateStr,
      time: timeStr,
      customer: customerName,
      customerPhone: customerPhone || '',
      orderType,
      packingCharge,
      payment: paymentType,
      items: cart.map((c) => ({
        name: c.name,
        qty: c.qty,
        rate: c.rate,
        image: c.image || c.img || '',
      })),
      subtotal,
      total,
    };

    try {
      const res = await fetch(`${API_BASE}/sales`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSalePayload),
      });

      if (res.ok) {
        const savedSale = await res.json();
        const displaySale = {
          ...savedSale,
          customerPhone: savedSale.customerPhone || customerPhone || '',
          id: savedSale.billNumber || billNumber,
        };
        setSales((prev) => [displaySale, ...prev]);
        setDualReceiptData(displaySale);
        setBillNumber((prev) => prev + 1);
        setCart([]);
      } else {
        alert('பில் சேவ் ஆகவில்லை! Backend சர்வர் ஓடுதா என்று பார்க்கவும்.');
      }
    } catch (err) {
      console.error('Save bill error:', err);
      alert('சர்வர் கனெக்ஷன் எரர்! Backend ரன் ஆகுதா என செக் பண்ணவும்.');
    }
  };

  const handleLoginSuccess = () => {
    localStorage.setItem('happyHomeStaffAuth', 'true');
    setPage('billing');
  };

  const handleLock = () => {
    localStorage.removeItem('happyHomeStaffAuth');
    setAccessPassword('');
    setPage('login');
  };

  if (page === 'login') {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="app-shell">
      <Navbar
        page={page}
        setPage={setPage}
        onProtectedNav={(target) => setOwnerModalTarget(target)}
        onLock={handleLock}
      />

      {loading ? (
        <div style={{ padding: '2rem', textAlign: 'center' }}>
          டேட்டா லோட் ஆகிறது...
        </div>
      ) : (
        <>
          {page === 'billing' && (
            <BillingPage
              dishes={dishes}
              cart={cart}
              addToCart={addToCart}
              updateQty={updateQty}
              clearCart={() => setCart([])}
              billNumber={billNumber}
              onGenerateBills={handleGenerateBills}
            />
          )}

          {page === 'dishes' && (
            <DishesPage
              dishes={dishes}
              setDishes={setDishes}
              apiBase={API_BASE}
              accessPassword={accessPassword}
            />
          )}

          {page === 'history' && (
            <HistoryPage
              sales={sales}
              apiBase={API_BASE}
              accessPassword={accessPassword}
            />
          )}
        </>
      )}

      <OwnerModal
        target={ownerModalTarget}
        onSuccess={(unlockedPage, verifiedPass) => {
          if (verifiedPass) setAccessPassword(verifiedPass);
          setPage(unlockedPage);
          setOwnerModalTarget(null);
        }}
        onClose={() => setOwnerModalTarget(null)}
      />

      <DualReceiptModal
        receipt={dualReceiptData}
        onClose={() => setDualReceiptData(null)}
      />
    </div>
  );
}