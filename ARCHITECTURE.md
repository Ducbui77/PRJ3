# 🏠 IoT Smart Home Backend System

Backend API cho hệ thống nhà thông minh (Smart Home) được xây dựng bằng **NestJS**, giao tiếp với devices qua **MQTT** và clients qua **HTTP/WebSocket**.

## 📋 Kiến Trúc Hệ Thống

### 3 Lớp Chính:

```
┌─────────────────────────────────────────────────────────────┐
│                    CLIENT LAYER                             │
│              (Web App / Mobile App)                          │
│          HTTP (REST API) + WebSocket (Realtime)             │
└──────────────────────┬──────────────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────────────┐
│              BACKEND LAYER (Brain)                          │
│                   NestJS Server                             │
│  - MQTT Service (Device Communication)                      │
│  - Device Service (Control & Status)                        │
│  - Business Logic (Rules & Automation)                      │
│  - WebSocket Gateway (Real-time Broadcast)                  │
└──────────────────────┬──────────────────────────────────────┘
                       │
                   MQTT (QoS)
                       │
┌──────────────────────▼──────────────────────────────────────┐
│              DEVICE LAYER                                   │
│         (ESP32 / ESP32-CAM / Sensors)                       │
│  - DHT22 (Temperature & Humidity)                           │
│  - Gas Sensor (MQ-5)                                        │
│  - PIR Sensor (Motion Detection)                            │
│  - Camera Module                                            │
└─────────────────────────────────────────────────────────────┘
```

## 🔌 Giao Thức Giao Tiếp

### MQTT (IoT Backbone)
- **Lightweight** protocol cho IoT devices
- **Publish/Subscribe** model
- **QoS Levels** (0, 1, 2)
- Topics: `<scope>/<device_type>/<device_id>/<channel>/<resource>`

### HTTP REST
- Client → Backend: Điều khiển thiết bị
- Endpoints: `/api/devices/*`, `/api/rules/*`

### WebSocket
- Backend → Client: Real-time updates
- Events: Device status, telemetry, alerts

## 📁 Cấu Trúc Thư Mục

```
src/
├── mqtt/                      # MQTT Service Module
│   ├── mqtt.constants.ts      # MQTT configs & topic builder
│   ├── mqtt.service.ts        # MQTT connection & pub/sub
│   └── mqtt.module.ts         # MQTT module
│
├── device/                    # Device Control Module
│   ├── device.service.ts      # Device logic & subscriptions
│   ├── device.controller.ts   # REST API endpoints
│   └── device.module.ts       # Device module
│
├── business/                  # Business Logic Module
│   ├── business-logic.service.ts  # Rules & automation
│   ├── business-logic.controller.ts # Rules API
│   └── business-logic.module.ts # Business logic module
│
├── gateway/                   # WebSocket Gateway
│   └── iot.gateway.ts         # Real-time broadcast
│
├── common/
│   └── dto/                   # Data Transfer Objects
│       └── index.ts           # All DTOs
│
├── app.module.ts              # Root module
└── main.ts                    # Entry point
```

## 📡 MQTT Topic Naming Convention

### Format:
```
<scope>/<device_type>/<device_id>/<channel>/<resource>
```

### Ví dụ:
```
home/light/living-room/command/power
home/esp32/esp32-main/status/temperature
home/esp32/esp32-main/telemetry/environment
home/esp32/esp32-main/event/motion
home/esp32/esp32-main/event/gas
```

## 📊 Phân Loại Dữ liệu MQTT

| Channel | Hướng | Mô tả | QoS |
|---------|-------|-------|-----|
| **command** | Backend → Device | Lệnh điều khiển | 1 |
| **status** | Device → Backend | Trạng thái hiện tại | 0 |
| **telemetry** | Device → Backend | Dữ liệu định kỳ (cảm biến) | 0 |
| **event** | Device → Backend | Sự kiện (nguy hiểm) | 1 |

**⚠️ Quan trọng: Telemetry ≠ Event**
- **Telemetry**: Dữ liệu thường xuyên (DHT22 mỗi 5 giây)
- **Event**: Chỉ gửi khi có sự kiện (motion, gas alert)

## 🎯 Luồng Nghiệp Vụ Chính

### 1️⃣ Điều Khiển Đèn từ App

```
User bấm nút trên app
↓
POST /api/devices/light/control
↓
Backend publish MQTT command → ESP32
↓
ESP32 thực thi + publish status
↓
Backend nhận status → broadcast WebSocket
↓
UI cập nhật realtime ✅
```

### 2️⃣ Điều Khiển Đèn bằng Nút Vật Lý

```
Nút nhấn trên ESP32
↓
ESP32 publish status
↓
Backend nhận → broadcast WebSocket
↓
UI cập nhật (dù user không thao tác) ✅
```

### 3️⃣ Đo Nhiệt Độ - Độ Ẩm (DHT22)

```
ESP32 đọc cảm biến
↓
Publish telemetry/environment
↓
Backend nhận → broadcast WebSocket
↓
UI hiển thị realtime + lưu DB ✅
```

### 4️⃣ Phát Hiện Khí Gas (Emergency)

```
Gas vượt ngưỡng
↓
ESP32 publish event/gas (QoS=1)
↓
Backend nhận → ⚠️ ALERT
↓
Backend broadcast alert WebSocket (CRITICAL)
↓
UI hiển thị cảnh báo khẩn cấp ✅
```

### 5️⃣ PIR + Camera (Logic ở Backend)

```
PIR phát hiện chuyển động
↓
ESP32 publish event/motion (QoS=1)
↓
Backend nhận event + áp dụng RULE
↓
Backend publish command/capture → ESP32-CAM
↓
Camera bắt đầu ghi hình ✅
↓
UI hiển thị video realtime ✅
```

**👉 Thiết bị không giao tiếp trực tiếp!**
- PIR không điều khiển camera trực tiếp
- Backend là "bộ não" điều phối tất cả

## 🚀 Cài Đặt & Chạy

### Prerequisites
- **Node.js** v18+
- **npm** hoặc **yarn**
- **MQTT Broker** (Mosquitto hoặc tương đương)

### 1. Clone & Install

```bash
cd backend
npm install
```

### 2. Setup Environment

```bash
cp .env.example .env
# Edit .env với cấu hình MQTT broker
```

### 3. Start Development

```bash
npm run start:dev
```

Output:
```
🚀 IoT Backend server running on http://localhost:3000
📡 WebSocket ready for real-time updates
🔌 MQTT service initialized
```

### 4. Test MQTT Connection

```bash
npm run start:dev
```

Kiểm tra logs để xác nhận MQTT kết nối thành công:
```
✅ Connected to MQTT Broker
✅ Subscribed to: home/+/+/status/+
✅ Subscribed to: home/+/+/telemetry/+
✅ Subscribed to: home/+/+/event/+
```

## 📚 API Endpoints

### Device Control

#### 1. Điều Khiển Đèn
```http
POST /api/devices/light/control
Content-Type: application/json

{
  "deviceId": "living-room",
  "power": true,
  "brightness": 80,
  "color": "#FFFFFF"
}
```

#### 2. Lấy Trạng Thái Thiết Bị
```http
GET /api/devices/light:living-room/state
```

Response:
```json
{
  "deviceId": "light:living-room",
  "state": {
    "power": true,
    "brightness": 80,
    "lastUpdate": 1706946000000
  }
}
```

#### 3. Lấy Trạng Thái Tất Cả Thiết Bị
```http
GET /api/devices/all/states
```

### Rules Management

#### 1. Lấy Tất Cả Rules
```http
GET /api/rules
```

#### 2. Tạo Rule Mới
```http
POST /api/rules
Content-Type: application/json

{
  "name": "motion_activate_camera",
  "trigger": {
    "type": "motion"
  },
  "actions": [
    {
      "deviceType": "camera",
      "deviceId": "esp32-cam-main",
      "command": {
        "action": "start",
        "duration": 30
      }
    }
  ],
  "enabled": true
}
```

#### 3. Cập Nhật Rule
```http
PUT /api/rules/rule_1706946000
```

#### 4. Xóa Rule
```http
DELETE /api/rules/rule_1706946000
```

#### 5. Lấy System Health
```http
GET /api/rules/health/status
```

## 🔌 WebSocket Events

### Client → Server

```javascript
socket.emit('ping', { timestamp: Date.now() });
```

### Server → Client (Broadcast)

```javascript
// Device Status Changed
socket.on('device:status_changed', (data) => {
  // { deviceType, deviceId, resource, value, timestamp }
});

// Device Telemetry (Sensor Data)
socket.on('device:telemetry', (data) => {
  // { deviceType, deviceId, data: { temperature, humidity }, timestamp }
});

// Device Event (Motion, Gas, etc.)
socket.on('device:event', (data) => {
  // { deviceType, deviceId, eventType, data, timestamp }
});

// Alert (Critical)
socket.on('alert', (data) => {
  // { alertType, message, severity, data, timestamp }
});

// System State
socket.on('system:state', (data) => {
  // { state: { ... }, timestamp }
});
```

## ⚙️ Configuration

### MQTT Broker

```typescript
// mqtt/mqtt.constants.ts
export const MQTT_BROKER = 'mqtt://localhost:1883';
export const DEFAULT_QOS = {
  'command': 1,     // At least once
  'status': 0,      // At most once
  'telemetry': 0,   // At most once
  'event': 1,       // At least once (high priority)
};
```

### System Rules

Default rules được khởi tạo tự động:

1. **Motion → Camera**
   - PIR phát hiện chuyển động
   - Backend kích hoạt camera + đèn hallway

2. **Gas Alert → Emergency**
   - Gas vượt ngưỡng (500 ppm)
   - Tắt tất cả đèn + alert cảnh báo

3. **Temperature Alerts**
   - Nhiệt độ cao (> 35°C)
   - Nhiệt độ thấp (< 15°C)

## 🔍 Debugging

### View Logs

```bash
# Development mode (all logs)
npm run start:dev

# Watch mode
npm run start:watch
```

### Test MQTT with mosquitto-cli

```bash
# Subscribe to all topics
mosquitto_sub -h localhost -t 'home/#' -v

# Publish test message
mosquitto_pub -h localhost -t 'home/esp32/esp32-main/status/power' -m '{"power": true}'
```

### WebSocket Client Test

```javascript
// browser console
const socket = io('http://localhost:3000');

socket.on('device:status_changed', (data) => {
  console.log('Device status:', data);
});

socket.emit('ping', { timestamp: Date.now() });
```

## 📈 Performance Considerations

1. **QoS Levels**
   - Commands & Events: QoS 1 (guaranteed delivery)
   - Status & Telemetry: QoS 0 (fire and forget)

2. **Topic Wildcards**
   - Use `+` để subscribe multiple devices: `home/+/+/status/+`
   - Use `#` cho subtree: `home/light/#`

3. **Payload Size**
   - Keep JSON payloads small (~100 bytes max)
   - Example: `{"power":true,"ts":1706946000}`

## 🛡️ Security (Future)

- [ ] JWT authentication
- [ ] MQTT authentication (username/password)
- [ ] HTTPS/WSS encryption
- [ ] Rate limiting
- [ ] API key management

## 📝 Development Notes

### Adding New Device Type

1. Add to `DEVICE_TYPES` in `mqtt/mqtt.constants.ts`
2. Create handler in `device.service.ts`
3. Add REST endpoint in `device.controller.ts`
4. Create business logic rules if needed

### Adding New Sensor

1. Define DTO in `common/dto/index.ts`
2. Subscribe to sensor topic in `device.service.ts`
3. Add telemetry handler
4. Broadcast via WebSocket
5. Add rules if needed

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📄 License

UNLICENSED

---

**Built with ❤️ using NestJS**
