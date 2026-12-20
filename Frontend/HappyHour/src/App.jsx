import React, { useState, useEffect } from 'react';
import './App.css';
import Login from './components/login';
import Navbar from './components/navbar';
import BillingPage from './components/billingpage';
import DishesPage from './components/dishespages';
import HistoryPage from './components/historypage';
import ProfitLossPage from './components/profitlosspage';
import AdminPage from './components/adminpage';
import OwnerModal from './components/ownermodel';
import DualReceiptModal from './components/dualreceiptmodal';

const API_BASE = 'https://happy-hour-backend-tzhy.onrender.com/api';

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

  // Owner Profile (Navbar Avatar & Admin Page-க்காக)
  const [ownerProfile, setOwnerProfile] = useState(() => {
    try {
      const saved = localStorage.getItem('happyHourOwnerProfile');
      return saved ? JSON.parse(saved) : { name: 'Admin', photo: '' };
    } catch {
      return { name: 'Admin', photo: '' };
    }
  });

  // Backend-லிருந்து Dishes, Sales மற்றும் Owner Public Profile எடுத்தல்
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const headers = accessPassword
          ? { 'x-access-password': accessPassword }
          : {};
        const [dishesRes, salesRes, profileRes] = await Promise.all([
          fetch(`${API_BASE}/dishes`),
          fetch(`${API_BASE}/sales`, { headers }),
          fetch(`${API_BASE}/auth/owner-profile`).catch(() => null),
        ]);

        if (dishesRes.ok) {
          const dishesData = await dishesRes.json();
          setDishes(
            Array.isArray(dishesData)
              ? dishesData.map((d) => ({ ...d, id: d._id || d.id }))
              : []
          );
        }

        if (salesRes.ok) {
          const salesData = await salesRes.json();
          const formattedSales = Array.isArray(salesData)
            ? salesData.map((s) => ({
                ...s,
                id: s.billNumber || s.id || s._id,
              }))
            : [];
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

        if (profileRes && profileRes.ok) {
          const pData = await profileRes.json();
          if (pData && (pData.ownerName || pData.ownerPhoto)) {
            const freshProfile = {
              name: pData.ownerName || 'Admin',
              email: pData.ownerEmail || '',
              phone: pData.ownerPhone || '',
              photo: pData.ownerPhoto || '',
            };
            setOwnerProfile(freshProfile);
            localStorage.setItem(
              'happyHourOwnerProfile',
              JSON.stringify(freshProfile)
            );
          }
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
    const isoDate = now.toISOString().split('T')[0];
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
    return <Login onLoginSuccess={handleLoginSuccess} apiBase={API_BASE} />;
  }

  return (
    <div className="app-shell">
      <Navbar
        page={page}
        setPage={setPage}
        onProtectedNav={(target) => setOwnerModalTarget(target)}
        onLock={handleLock}
        ownerProfile={ownerProfile}
        isOwnerUnlocked={Boolean(accessPassword)}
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

          {page === 'profit-loss' && (
            <ProfitLossPage
              sales={sales}
              apiBase={API_BASE}
              accessPassword={accessPassword}
            />
          )}

          {page === 'admin' && (
            <AdminPage
              apiBase={API_BASE}
              accessPassword={accessPassword}
              ownerProfile={ownerProfile}
              onProfileUpdated={(updatedProf, newOwnerPass) => {
                setOwnerProfile(updatedProf);
                if (newOwnerPass) setAccessPassword(newOwnerPass);
              }}
            />
          )}
        </>
      )}

      <OwnerModal
        target={ownerModalTarget}
        apiBase={API_BASE}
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