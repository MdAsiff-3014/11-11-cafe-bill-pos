import React, { useState, useRef } from 'react';
import { Trash2, Pencil, ImagePlus, X } from 'lucide-react';

const DEFAULT_API = 'https://happy-hour-backend-tzhy.onrender.com/api';

export default function DishesPage({
  dishes = [],
  setDishes,
  apiBase,
  accessPassword,
}) {
  const API_BASE = apiBase || import.meta.env.VITE_API_URL || DEFAULT_API;
  const safeDishes = Array.isArray(dishes) ? dishes : [];

  const [name, setName] = useState('');
  const [rate, setRate] = useState('');
  const [category, setCategory] = useState('Snacks');
  const [imgData, setImgData] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const fileInputRef = useRef(null);

  const getHeaders = (includeJson = true) => {
    const headers = {};
    if (includeJson) headers['Content-Type'] = 'application/json';
    if (accessPassword) headers['x-access-password'] = accessPassword;
    return headers;
  };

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

  const resetForm = () => {
    setName('');
    setRate('');
    setCategory('Snacks');
    setImgData('');
    setEditingId(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleEditClick = (dish) => {
    const dishId = dish._id || dish.id;
    setEditingId(dishId);
    setName(dish.name || '');
    setRate(dish.rate || '');
    setCategory(dish.category || 'Snacks');
    setImgData(dish.img || dish.image || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleStock = async (dish) => {
    const dishId = dish._id || dish.id;
    if (!dishId || togglingId === dishId) return;

    const currentStock = dish.inStock !== false;
    const nextStock = !currentStock;

    setTogglingId(dishId);
    try {
      const res = await fetch(`${API_BASE}/dishes/${dishId}/stock`, {
        method: 'PATCH',
        headers: getHeaders(true),
        body: JSON.stringify({ inStock: nextStock }),
      });

      if (res.ok) {
        const updatedDish = await res.json();
        if (setDishes) {
          setDishes(
            safeDishes.map((item) =>
              (item._id || item.id) === dishId
                ? { ...item, ...updatedDish, inStock: updatedDish.inStock }
                : item
            )
          );
        }
      } else {
        alert('ஸ்டாக் நிலையை மாற்ற முடியவில்லை! Backend அப்டேட் ஆகியிருக்கானு செக் பண்ணவும்.');
      }
    } catch (err) {
      console.error('Toggle stock error:', err);
      alert('சர்வர் கனெக்ஷன் எரர்!');
    } finally {
      setTogglingId(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !rate || submitting) return;

    setSubmitting(true);
    try {
      const isEditing = Boolean(editingId);
      const url = isEditing
        ? `${API_BASE}/dishes/${editingId}`
        : `${API_BASE}/dishes`;
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: getHeaders(true),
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
        const normalizedDish = {
          ...savedDish,
          id: savedDish._id || savedDish.id || editingId,
          _id: savedDish._id || savedDish.id || editingId,
          img: savedDish.img || savedDish.image || imgData,
          inStock: savedDish.inStock !== false,
        };

        if (setDishes) {
          if (isEditing) {
            setDishes(
              safeDishes.map((item) =>
                (item._id || item.id) === editingId ? normalizedDish : item
              )
            );
          } else {
            setDishes([...safeDishes, normalizedDish]);
          }
        }

        resetForm();
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(
          `${isEditing ? 'அப்டேட்' : 'சேவ்'} ஆகவில்லை! (Status: ${res.status}) - ${
            errData.message || errData.error || 'Backend route சரிபார்க்கவும்.'
          }`
        );
      }
    } catch (err) {
      console.error('Save dish error:', err);
      alert(
        `சர்வர் கனெக்ஷன் எரர்! API URL: ${API_BASE} — Backend ரன் ஆகுதா என செக் பண்ணவும்.`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (dish) => {
    const dishId = dish._id || dish.id;
    if (!dishId) {
      alert('Dish ID கிடைக்கவில்லை! பேஜை ரீஃப்ரெஷ் செய்து பார்க்கவும்.');
      return;
    }

    if (!window.confirm(`"${dish.name}"-ஐ டெலீட் செய்யலாமா?`)) return;

    try {
      const res = await fetch(`${API_BASE}/dishes/${dishId}`, {
        method: 'DELETE',
        headers: getHeaders(false),
      });

      if (res.ok) {
        if (setDishes) {
          setDishes(
            safeDishes.filter((item) => (item._id || item.id) !== dishId)
          );
        }
        if (editingId === dishId) resetForm();
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(
          `டிஷ் டெலீட் ஆகவில்லை! (Status: ${res.status}) - ${
            errData.message || errData.error || 'Backend DELETE route செக் பண்ணவும்.'
          }`
        );
      }
    } catch (err) {
      console.error('Delete dish error:', err);
      alert('சர்வர் கனெக்ஷன் எரர்!');
    }
  };

return (
    <main className="main-container narrow-container">
      {/* ADD / EDIT DISH CARD */}
      <div className="card">
        <h2 className="card-heading">
          {editingId ? 'Edit Dish' : 'Add New Dish to Menu'}
        </h2>
        <p className="card-subtext">
          {editingId
            ? 'Update dish name, rate, category, or photo below.'
            : 'Rates set here are locked during counter billing.'}
        </p>

        <form onSubmit={handleSubmit} className="add-dish-form">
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
                padding: '9px 14px',
                fontSize: '13.5px',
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

          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting
                ? 'Saving...'
                : editingId
                ? 'Update Dish'
                : '+ Add'}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="btn-secondary"
                disabled={submitting}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* ACTIVE MENU 5-COLUMN TABLE FORMAT */}
      <div className="card no-padding">
        <div className="table-header-bar">
          <h3>Active Menu ({safeDishes.length})</h3>
        </div>

        {/* Table Column Headers */}
        <div className="active-menu-grid-header">
          <span>Photo</span>
          <span>Product</span>
          <span style={{ textAlign: 'center' }}>Stock</span>
          <span className="text-right">Price</span>
          <span style={{ textAlign: 'center' }}>Edit</span>
        </div>

        <div>
          {safeDishes.map((d) => {
            const dishId = d._id || d.id;
            const dishImage = d.img || d.image;
            const isAvailable = d.inStock !== false;

            return (
              <div
                key={dishId}
                className="active-menu-row"
                style={{ opacity: isAvailable ? 1 : 0.7 }}
              >
                {/* 1. Full Image Column */}
                <div>
                  {dishImage ? (
                    <img
                      src={dishImage}
                      alt={d.name}
                      className="menu-col-img"
                    />
                  ) : (
                    <div className="menu-col-img-placeholder">
                      {d.name ? d.name.charAt(0).toUpperCase() : '?'}
                    </div>
                  )}
                </div>

                {/* 2. Product Name & Category Column */}
                <div className="menu-col-product">
                  <p
                    className="dish-name"
                    style={{
                      textDecoration: isAvailable ? 'none' : 'line-through',
                    }}
                  >
                    {d.name}
                  </p>
                  <span className="muted-text">{d.category}</span>
                </div>

                {/* 3. Middle In Stock / Out of Stock Column */}
                <div className="menu-col-stock">
                  <button
                    type="button"
                    onClick={() => handleToggleStock(d)}
                    disabled={togglingId === dishId}
                    title={
                      isAvailable
                        ? 'Click to mark Out of Stock'
                        : 'Click to mark In Stock'
                    }
                    className={`stock-toggle-pill ${
                      isAvailable ? 'in' : 'out'
                    }`}
                  >
                    {togglingId === dishId
                      ? '...'
                      : isAvailable
                      ? 'In Stock'
                      : 'Out of Stock'}
                  </button>
                </div>

                {/* 4. Price Column */}
                <div className="menu-col-price">₹{d.rate}</div>

                {/* 5. Stacked Edit (Top) & Delete (Bottom) Actions Column */}
                <div className="menu-col-actions">
                  <button
                    type="button"
                    onClick={() => handleEditClick(d)}
                    className="menu-action-btn edit"
                    title="Edit Dish"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(d)}
                    className="menu-action-btn delete"
                    title="Delete Dish"
                  >
                    <Trash2 size={14} />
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