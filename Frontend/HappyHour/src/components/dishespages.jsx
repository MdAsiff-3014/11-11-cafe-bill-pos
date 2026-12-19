import React, { useState, useRef } from 'react';
import { Trash2, ImagePlus, X } from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export default function DishesPage({ dishes, setDishes }) {
  const [name, setName] = useState('');
  const [rate, setRate] = useState('');
  const [category, setCategory] = useState('Snacks');
  const [imgData, setImgData] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef(null);

  // போட்டோவை 300x300 சைஸுக்கு சுருக்கி (Compress) Base64 ஆக மாற்றுதல்
  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_SIZE = 300;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_SIZE) {
            height *= MAX_SIZE / width;
            width = MAX_SIZE;
          }
        } else {
          if (height > MAX_SIZE) {
            width *= MAX_SIZE / height;
            height = MAX_SIZE;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const compressedBase64 = canvas.toDataURL('image/jpeg', 0.75);
        setImgData(compressedBase64);
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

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
          img: imgData,
          image: imgData,
        }),
      });

      if (res.ok) {
        const savedDish = await res.json();
        setDishes([
          ...dishes,
          {
            ...savedDish,
            id: savedDish._id || savedDish.id,
            img: savedDish.img || savedDish.image || imgData,
          },
        ]);
        setName('');
        setRate('');
        setImgData('');
        if (fileInputRef.current) fileInputRef.current.value = '';
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(`டிஷ் சேவ் ஆகவில்லை! (Status: ${res.status}) - ${errData.message || errData.error || 'Backend route/DB சரிபார்க்கவும்.'}`);
      }
    } catch (err) {
      console.error('Add dish error:', err);
      alert(`சர்வர் கனெக்ஷன் எரர்! API URL: ${API_BASE} — Backend ரன் ஆகுதா என செக் பண்ணவும்.`);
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
        <p className="card-subtext">
          Rates set here are locked during counter billing.
        </p>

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

          {/* PHOTO UPLOAD BUTTON & PREVIEW */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              style={{ display: 'none' }}
              id="dish-photo-upload"
            />
            <label
              htmlFor="dish-photo-upload"
              className="btn-secondary"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
                padding: '0.55rem 0.85rem',
                fontSize: '0.85rem',
                whiteSpace: 'nowrap',
              }}
            >
              <ImagePlus size={16} />
              {imgData ? 'Change Photo' : 'Add Photo'}
            </label>

            {imgData && (
              <div style={{ position: 'relative', display: 'inline-block' }}>
                <img
                  src={imgData}
                  alt="Preview"
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '6px',
                    objectFit: 'cover',
                    border: '1px solid #cbd5e1',
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    setImgData('');
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  style={{
                    position: 'absolute',
                    top: '-6px',
                    right: '-6px',
                    background: '#ef4444',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '50%',
                    width: '16px',
                    height: '16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  <X size={10} />
                </button>
              </div>
            )}
          </div>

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
          {dishes.map((d) => {
            const dishImage = d.img || d.image;
            return (
              <div key={d.id} className="menu-list-row">
                <div className="menu-item-left">
                  {dishImage ? (
                    <img src={dishImage} alt={d.name} className="thumb-img" />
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
            );
          })}
        </div>
      </div>
    </main>
  );
}