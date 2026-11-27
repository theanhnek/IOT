import React from 'react';

function PumpCard({ pumpRelay, onTogglePump }) {
  return (
    <section className="card" id="cardPump">
      <div className="card-header-area">
        <h2>
          <span>💧</span> Máy Bơm Nước (Relay)
        </h2>
      </div>

      <div className="card-body-area">
        <div className={`pump-graphic ${pumpRelay ? 'active' : ''}`}>
          {pumpRelay && <div className="water-waves"></div>}
          <div className="pump-icon">{pumpRelay ? '🌊' : '💤'}</div>
        </div>

        <div className="relay-status-text">
          <div className="relay-state" style={{ color: pumpRelay ? '#0284c7' : '#0f172a' }}>
            {pumpRelay ? 'Máy Bơm Đang Tưới Cây' : 'Máy Bơm Đang Tắt'}
          </div>
          <div className="relay-sub">
            {pumpRelay
              ? 'Relay ESP32 đóng (Kích hoạt máy bơm ON)'
              : 'Relay ở trạng thái ngắt (OFF)'}
          </div>
        </div>
      </div>

      <div className="card-footer-area">
        <button
          className={`btn-action btn-pump ${pumpRelay ? 'active' : ''}`}
          onClick={onTogglePump}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
          >
            <path d="M12 2v10" />
            <path d="M18.4 6.6a9 9 0 1 1-12.8 0" />
          </svg>
          <span>{pumpRelay ? 'Dừng Tưới (Tắt Máy Bơm)' : 'Bật Máy Bơm Tưới Cây'}</span>
        </button>
      </div>
    </section>
  );
}

export default PumpCard;
