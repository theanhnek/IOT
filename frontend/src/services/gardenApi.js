export const BACKEND_URL = 'http://localhost:5000';

function getAuthHeaders(extra = {}) {
  const token = localStorage.getItem('smart_pot_token');
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
}

// 1. Gọi API yêu cầu kiểm tra độ ẩm đất
export async function checkMoistureApi() {
  const response = await fetch(`${BACKEND_URL}/api/check-moisture`, {
    method: 'POST',
    headers: getAuthHeaders(),
  });
  return response.json();
}

// 2. Gọi API bật/tắt máy bơm nước
export async function togglePumpApi(state) {
  const response = await fetch(`${BACKEND_URL}/api/pump`, {
    method: 'POST',
    headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ state }),
  });
  return response.json();
}

// 3. Gọi API đọc dữ liệu DHT11
export async function readDhtApi() {
  const response = await fetch(`${BACKEND_URL}/api/read-dht`, {
    method: 'POST',
    headers: getAuthHeaders(),
  });
  return response.json();
}

// 4. Gọi API bật/tắt Còi báo động / Relay định vị chậu
export async function toggleLocateApi(state) {
  const response = await fetch(`${BACKEND_URL}/api/locate`, {
    method: 'POST',
    headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ state }),
  });
  return response.json();
}
