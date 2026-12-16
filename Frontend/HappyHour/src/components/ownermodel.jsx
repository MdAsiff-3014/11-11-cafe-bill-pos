import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';

export default function OwnerModal({ target, onSuccess, onClose }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  if (!target) return null;

  const handleVerify = (e) => {
    e.preventDefault();
    if (password === 'owner@123') {
      setPassword('');
      setError('');
      onSuccess(target);
    } else {
      setError('Incorrect owner password!');
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-box sm-modal">
        <div className="shield-icon-box">
          <ShieldCheck size={24} />
        </div>
        <h3>Owner Access Required</h3>
        <p className="muted-text">
          Enter shop owner password to view{' '}
          {target === 'history' ? 'Sales History' : 'Menu Settings'}.
        </p>

        <form onSubmit={handleVerify} className="form-stack mt-4">
          <input
            type="password"
            autoFocus
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter owner password"
            className="input-field"
          />
          {error && <p className="error-text">{error}</p>}
          <div className="modal-actions">
            <button type="submit" className="btn-primary flex-1">
              Unlock
            </button>
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}