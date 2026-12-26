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
    return localStorage.getItem('cafe1111StaffAuth') === 'true'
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

  const [ownerProfile, setOwnerProfile] = useState(() => {
    try {
      const saved = localStorage.getItem('cafe1111OwnerProfile');
      return saved ? JSON.parse(saved) : { name: 'Admin', photo: '' };
    } catch {
      return { name: 'Admin', photo: '' };
    }
  });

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
              'cafe1111OwnerProfile',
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
    specialInstructions,
    orderType,
    packingCharge,
    paymentType,
    subtotal,
    total,
  }) => {
    const now = new Date();
    const isoDate = now.toLocaleDateString('en-CA', {
      timeZone: 'Asia/Kolkata',
    });
    const dateStr = now.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const timeStr = now.toLocaleTimeString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    const newSalePayload = {
      billNumber,
      isoDate,
      date: dateStr,
      time: timeStr,
      customer: customerName,
      customerPhone: customerPhone || '',
      specialInstructions: specialInstructions || '',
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
          specialInstructions:
            savedSale.specialInstructions || specialInstructions || '',
          id: savedSale.billNumber || billNumber,
        };
        setSales((prev) => [displaySale, ...prev]);
        setDualReceiptData(displaySale);
        setBillNumber((prev) => prev + 1);
        setCart([]);
      } else {
        alert('Failed to save order. Please check the server connection.');
      }
    } catch (err) {
      console.error('Save bill error:', err);
      alert(
        'Server connection error. Please ensure the backend server is running.'
      );
    }
  };

  const handleLoginSuccess = () => {
    localStorage.setItem('cafe1111StaffAuth', 'true');
    setPage('billing');
  };

  const handleLock = () => {
    localStorage.removeItem('cafe1111StaffAuth');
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
        <div style={{ padding: '2rem', textAlign: 'center', fontWeight: 700 }}>
          Loading 11:11 Cafe POS...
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
              apiBase={API_BASE}
              accessPassword={accessPassword}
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
        isOpen={Boolean(dualReceiptData)}
        orderData={dualReceiptData}
        onClose={() => setDualReceiptData(null)}
      />
    </div>
  );
}