import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export default function DishesPage({ dishes, setDishes }) {
  const [name, setName] = useState('');
  const [rate, setRate] = useState('');
  const [category, setCategory] = useState('Snacks');
  const [submitting, setSubmitting] = useState(false);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!name.trim() || !rate || submitting) return;

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/dishes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          rate: Number(rate),
          category,
          img: '',
        }),
      });

      if (res.ok) {
        const savedDish = await res.json();
        setDishes([
          ...dishes,
          { ...savedDish, id: savedDish._id || savedDish.id },
        ]);
        setName('');
        setRate('');
      } else {
        alert('டிஷ் சேவ் ஆகவில்லை! Backend சர்வர் ஓடுதா என்று பார்க்கவும்.');
      }
    } catch (err) {
      console.error('Add dish error:', err);
      alert('சர்வர் கனெக்ஷன் எரர்! Backend ரன் ஆகுதா என செக் பண்ணவும்.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/dishes/${id}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        setDishes(dishes.filter((item) => item.id !== id));
      } else {
        alert('டிஷ் டெலீட் ஆகவில்லை!');
      }
    } catch (err) {
      console.error('Delete dish error:', err);
      alert('சர்வர் கனெக்ஷன் எரர்!');
    }
  };

  return (
    <main className="main-container narrow-container">
      <div className="card">
        <h2 className="card-heading">Add New Dish to Menu</h2>
        <p className="card-subtext">Rates set here are locked during counter billing.</p>

        <form onSubmit={handleAdd} className="add-dish-form">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Dish Name (e.g. Paneer Tikka)"
            className="input-field"
          />
          <input
            type="number"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
            placeholder="Rate (₹)"
            className="input-field"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="input-field"
          >
            <option>Snacks</option>
            <option>Beverages</option>
            <option>Main Course</option>
          </select>
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : '+ Add'}
          </button>
        </form>
      </div>

      <div className="card no-padding">
        <div className="table-header-bar">
          <h3>Active Menu ({dishes.length})</h3>
        </div>
        <div className="divide-list">
          {dishes.map((d) => (
            <div key={d.id} className="menu-list-row">
              <div className="menu-item-left">
                {d.img ? (
                  <img src={d.img} alt={d.name} className="thumb-img" />
                ) : (
                  <div className="thumb-placeholder">{d.name.charAt(0)}</div>
                )}
                <div>
                  <p className="dish-name">{d.name}</p>
                  <span className="muted-text">{d.category}</span>
                </div>
              </div>
              <div className="menu-item-right">
                <span className="dish-price">₹{d.rate}</span>
                <button
                  onClick={() => handleDelete(d.id)}
                  className="btn-icon-danger"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}