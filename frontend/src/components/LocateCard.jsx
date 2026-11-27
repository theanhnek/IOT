import React from 'react';

function LocateCard({ locateRelay, onToggleLocate }) {
  return (
    <section className="card" id="cardLocate">
      <div className="card-header-area">
        <h2>
          <span>📍</span> Định Vị Chậu (Relay)
        </h2>
      </div>

      <div className="card-body-area">
        <div className={`locate-graphic ${locateRelay ? 'active' : ''}`}>
          {locateRelay && <div className="radar-waves"></div>}
          <div className="locate-icon">{locateRelay ? '🔔' : '🪴'}</div>
        </div>

        <div className="locate-status-text">
          <div className="locate-state" style={{ color: locateRelay ? '#7c3aed' : '#0f172a' }}>
            {locateRelay ? 'Đang Định Vị Chậu...' : 'Chế Độ Chờ'}
          </div>
          <div className="locate-sub">
            {locateRelay
              ? 'Relay đóng: Còi/Đèn chậu phát tín hiệu (ON)'
              : 'Relay định vị ngắt (OFF)'}
          </div>
        </div>
      </div>

      <div className="card-footer-area">
        <button
          className={`btn-action btn-locate ${locateRelay ? 'active' : ''}`}
          onClick={onToggleLocate}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
          >
            <path d="M12 2a8 8 0 0 0-8 8c0 5.25 8 12 8 12s8-6.75 8-12a8 8 0 0 0-8-8z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          <span>{locateRelay ? 'Dừng Định Vị (Tắt Relay)' : 'Bấm Relay Định Vị Chậu'}</span>
        </button>
      </div>
    </section>
  );
}

export default LocateCard;
