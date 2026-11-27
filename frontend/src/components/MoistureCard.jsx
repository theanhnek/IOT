import React from 'react';

function MoistureCard({ moisture, loading, onCheckMoisture }) {
  const CIRCUMFERENCE = 471;
  const gaugeOffset =
    CIRCUMFERENCE - (Math.min(100, Math.max(0, moisture.value)) / 100) * CIRCUMFERENCE;

  let moistureColor = '#10b981';
  let moistureBg = 'var(--status-green-bg)';
  let moistureIcon = '🟢';
  let moistureLabel = 'Rất Tốt (Lý Tưởng)';

  if (moisture.value < 35) {
    moistureColor = '#ef4444';
    moistureBg = 'var(--status-red-bg)';
    moistureIcon = '🔴';
    moistureLabel = 'Xấu (Quá Khô - Cần Tưới)';
  } else if (moisture.value <= 60) {
    moistureColor = '#f59e0b';
    moistureBg = 'var(--status-yellow-bg)';
    moistureIcon = '🟡';
    moistureLabel = 'Tạm Ổn (Độ Ẩm TB)';
  }

  return (
    <section className="card" id="cardMoisture">
      <div className="card-header-area">
        <h2>
          <span>🌱</span> Độ Ẩm Đất (Moisture)
        </h2>
      </div>

      <div className="card-body-area">
        <div className="gauge-wrapper">
          <svg className="gauge-svg" viewBox="0 0 180 180">
            <circle className="gauge-bg" cx="90" cy="90" r="75"></circle>
            <circle
              className="gauge-bar"
              cx="90"
              cy="90"
              r="75"
              stroke={moistureColor}
              style={{ strokeDashoffset: gaugeOffset }}
            ></circle>
          </svg>
          <div className="gauge-content">
            <div>
              <span className="moisture-value">{moisture.value}</span>
              <span className="moisture-unit">%</span>
            </div>
            <span className="moisture-label">Độ ẩm đất</span>
          </div>
        </div>

        <div className="status-pill" style={{ background: moistureBg, color: moistureColor }}>
          <span>{moistureIcon}</span>
          <span>{moistureLabel}</span>
        </div>

        <div className="color-legend">
          <div className="color-gradient-bar"></div>
        </div>
      </div>

      <div className="card-footer-area">
        <button
          className="btn-action btn-sky-blue"
          onClick={onCheckMoisture}
          disabled={loading}
        >
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
          >
            <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
          </svg>
          {loading ? 'Đang nhận từ ESP32...' : 'Kiểm Tra Độ Ẩm Ngay'}
        </button>
      </div>
    </section>
  );
}

export default MoistureCard;
