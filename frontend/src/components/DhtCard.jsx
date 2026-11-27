import React from 'react';

function DhtCard({ dht, loading, onUpdateDht }) {
  const tempTag =
    dht.temperature > 31 ? 'Nắng Nóng' : dht.temperature < 25 ? 'Se Lạnh' : 'Dễ Chịu';
  const humidTag =
    dht.humidity > 75 ? 'Độ Ẩm Cao' : dht.humidity < 55 ? 'Hanh Khô' : 'Lý Tưởng';
  const isEnvGood = dht.temperature <= 31 && dht.humidity >= 55 && dht.humidity <= 78;

  return (
    <section className="card" id="cardDHT11">
      <div className="card-header-area">
        <h2>
          <span>🌡️</span> Môi Trường (DHT11)
        </h2>
      </div>

      <div className="card-body-area">
        <div className="dht-box-group">
          {/* Nhiệt độ */}
          <div className="dht-metric-box">
            <div>
              <div className="metric-name">Nhiệt Độ Không Khí</div>
              <div className="metric-desc">Xung quanh chậu cây</div>
            </div>
            <div className="dht-right">
              <div>
                <span className="dht-value" style={{ color: '#ea580c' }}>
                  {dht.temperature}
                </span>
                <span className="dht-unit">°C</span>
              </div>
              <span
                className="dht-status-tag"
                style={{ background: '#ffedd5', color: '#c2410c' }}
              >
                {tempTag}
              </span>
            </div>
          </div>

          {/* Độ ẩm không khí */}
          <div className="dht-metric-box">
            <div>
              <div className="metric-name">Độ Ẩm Không Khí</div>
              <div className="metric-desc">Air Humidity (%RH)</div>
            </div>
            <div className="dht-right">
              <div>
                <span className="dht-value" style={{ color: '#0891b2' }}>
                  {dht.humidity}
                </span>
                <span className="dht-unit">%</span>
              </div>
              <span
                className="dht-status-tag"
                style={{ background: '#cffafe', color: '#0e7490' }}
              >
                {humidTag}
              </span>
            </div>
          </div>

          {/* Đánh giá chung */}
          <div className="dht-summary-bar">
            <span>Đánh giá chung:</span>
            <strong style={{ color: isEnvGood ? '#059669' : '#d97706' }}>
              {isEnvGood ? '🟢 Môi trường lý tưởng' : '🟡 Cần lưu ý thông gió'}
            </strong>
          </div>
        </div>
      </div>

      <div className="card-footer-area">
        <button
          className="btn-action btn-sky-blue"
          onClick={onUpdateDht}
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
            <path d="M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
          </svg>
          {loading ? 'Đang đọc DHT11...' : 'Đọc Dữ Liệu DHT11'}
        </button>
      </div>
    </section>
  );
}

export default DhtCard;
