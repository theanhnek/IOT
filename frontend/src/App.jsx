import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import {
  BACKEND_URL,
  checkMoistureApi,
  togglePumpApi,
  readDhtApi,
  toggleLocateApi,
} from './services/gardenApi';
import MoistureCard from './components/MoistureCard';
import PumpCard from './components/PumpCard';
import DhtCard from './components/DhtCard';
import LocateCard from './components/LocateCard';
import './App.css';

function App() {
  const [moisture, setMoisture] = useState({ value: 72, status: 'good' });
  const [pumpRelay, setPumpRelay] = useState(false);
  const [dht, setDht] = useState({ temperature: 27.8, humidity: 68 });
  const [locateRelay, setLocateRelay] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [mqttConnected, setMqttConnected] = useState(false);

  const [loadingMoisture, setLoadingMoisture] = useState(false);
  const [loadingDht, setLoadingDht] = useState(false);

  useEffect(() => {
    const socket = io(BACKEND_URL, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
    });

    socket.on('connect', () => {
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('init_state', (data) => {
      if (data.soilMoisture) setMoisture(data.soilMoisture);
      if (typeof data.pumpRelay === 'boolean') setPumpRelay(data.pumpRelay);
      if (data.dht11) setDht(data.dht11);
      if (typeof data.locateRelay === 'boolean') setLocateRelay(data.locateRelay);
      if (typeof data.mqttConnected === 'boolean') setMqttConnected(data.mqttConnected);
    });

    socket.on('moisture_update', (data) => {
      setMoisture(data);
      setLoadingMoisture(false);
    });

    socket.on('dht_update', (data) => {
      setDht(data);
      setLoadingDht(false);
    });

    socket.on('pump_update', (data) => {
      setPumpRelay(data.pumpRelay);
    });

    socket.on('locate_update', (data) => {
      setLocateRelay(data.locateRelay);
    });

    socket.on('mqtt_status', (data) => {
      setMqttConnected(data.connected);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const handleCheckMoisture = async () => {
    setLoadingMoisture(true);
    try {
      await checkMoistureApi();
    } catch {
      setTimeout(() => {
        const testVals = [24, 48, 76, 18, 55, 82, 32, 68];
        const val = testVals[Math.floor(Math.random() * testVals.length)];
        const status = val < 35 ? 'bad' : val <= 60 ? 'medium' : 'good';
        setMoisture({ value: val, status });
        setLoadingMoisture(false);
      }, 500);
    }
  };

  const handleTogglePump = async () => {
    const nextState = !pumpRelay;
    setPumpRelay(nextState);
    try {
      await togglePumpApi(nextState);
    } catch (err) {
      console.error('Lỗi khi gọi API pump:', err);
    }
  };

  const handleUpdateDHT = async () => {
    setLoadingDht(true);
    try {
      await readDhtApi();
    } catch {
      setTimeout(() => {
        const simTemp = parseFloat((24 + Math.random() * 9).toFixed(1));
        const simHumid = Math.floor(50 + Math.random() * 35);
        setDht({ temperature: simTemp, humidity: simHumid });
        setLoadingDht(false);
      }, 500);
    }
  };

  const handleToggleLocate = async () => {
    const nextState = !locateRelay;
    setLocateRelay(nextState);
    try {
      await toggleLocateApi(nextState);
    } catch (err) {
      console.error('Lỗi khi gọi API locate:', err);
    }
  };

  return (
    <div className="container">
      <header>
        <div className="header-badges">
          <div className="badge-iot">
            <span className="dot"></span>
            Hệ Thống IoT Nông Nghiệp Thông Minh ESP32
          </div>
          <div className={`badge-status ${isConnected ? 'connected' : 'disconnected'}`}>
            <span>{isConnected ? '● Web Backend: Kết Nối' : '○ Web Backend: Ngoại Tuyến'}</span>
          </div>
          <div className={`badge-status ${mqttConnected ? 'connected' : 'disconnected'}`}>
            <span>{mqttConnected ? '● MQTT Broker: Hoạt Động' : '○ MQTT Broker: Chưa Sẵn Sàng'}</span>
          </div>
        </div>
        <h1>Bảng Điều Khiển & Giám Sát Cây Trồng</h1>
        <p className="subtitle">
          React Frontend + Node.js Express Backend &bull; Giao tiếp thời gian thực qua WebSocket & MQTT
        </p>
      </header>

      <div className="dashboard-grid">
        <MoistureCard
          moisture={moisture}
          loading={loadingMoisture}
          onCheckMoisture={handleCheckMoisture}
        />
        <PumpCard pumpRelay={pumpRelay} onTogglePump={handleTogglePump} />
        <DhtCard dht={dht} loading={loadingDht} onUpdateDht={handleUpdateDHT} />
        <LocateCard locateRelay={locateRelay} onToggleLocate={handleToggleLocate} />
      </div>
    </div>
  );
}

export default App;
