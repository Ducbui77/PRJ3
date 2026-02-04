# 📡 IoT Backend API Documentation

## Base URL
```
http://localhost:3000
WebSocket: ws://localhost:3000
```

---

## 🎛️ Device Control API

### 1. Control Light

**Endpoint:** `POST /api/devices/light/control`

**Description:** Điều khiển đèn từ app (bật/tắt, độ sáng, màu sắc)

**Request Body:**
```json
{
  "deviceId": "living-room",
  "power": true,
  "brightness": 80,
  "color": "#FFFFFF"
}
```

**Parameters:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| deviceId | string | ✅ | Định danh thiết bị (e.g., "living-room", "bedroom") |
| power | boolean | ✅ | Bật (true) hoặc tắt (false) |
| brightness | number | ❌ | Độ sáng (0-100), default: 100 |
| color | string | ❌ | Màu hex (#FFFFFF), default: #FFFFFF |

**Response:**
```json
{
  "success": true,
  "message": "Light living-room controlled"
}
```

**Example:**
```bash
curl -X POST http://localhost:3000/api/devices/light/control \
  -H "Content-Type: application/json" \
  -d '{
    "deviceId": "living-room",
    "power": true,
    "brightness": 75
  }'
```

---

### 2. Get Device State

**Endpoint:** `GET /api/devices/:deviceId/state`

**Description:** Lấy trạng thái hiện tại của một thiết bị

**Parameters:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| deviceId | string | ✅ | Định danh thiết bị (path param) |

**Response:**
```json
{
  "deviceId": "light:living-room",
  "state": {
    "power": true,
    "brightness": 75,
    "color": "#FFFFFF",
    "lastUpdate": 1706946000000
  }
}
```

**Example:**
```bash
curl http://localhost:3000/api/devices/light:living-room/state
```

---

### 3. Get All Devices State

**Endpoint:** `GET /api/devices/all/states`

**Description:** Lấy trạng thái của tất cả thiết bị trong hệ thống

**Response:**
```json
{
  "devices": {
    "light:living-room": {
      "power": true,
      "brightness": 75,
      "lastUpdate": 1706946000000
    },
    "light:bedroom": {
      "power": false,
      "brightness": 0,
      "lastUpdate": 1706945900000
    },
    "esp32:esp32-main": {
      "temperature": 22.5,
      "humidity": 65,
      "lastUpdate": 1706946000000
    }
  }
}
```

**Example:**
```bash
curl http://localhost:3000/api/devices/all/states
```

---

## 🎯 Rules Management API

### 4. Get All Rules

**Endpoint:** `GET /api/rules`

**Description:** Lấy danh sách tất cả rules trong hệ thống

**Response:**
```json
{
  "total": 3,
  "rules": [
    {
      "id": "rule_1706946000",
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
    },
    {
      "id": "rule_1706946001",
      "name": "gas_alert_emergency",
      "trigger": {
        "type": "gas",
        "value": 500
      },
      "actions": [
        {
          "deviceType": "light",
          "deviceId": "living-room",
          "command": {
            "power": false
          }
        }
      ],
      "enabled": true
    }
  ]
}
```

**Example:**
```bash
curl http://localhost:3000/api/rules
```

---

### 5. Get Single Rule

**Endpoint:** `GET /api/rules/:ruleId`

**Description:** Lấy chi tiết một rule cụ thể

**Parameters:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| ruleId | string | ✅ | ID của rule (path param) |

**Response:**
```json
{
  "rule": {
    "id": "rule_1706946000",
    "name": "motion_activate_camera",
    "trigger": { "type": "motion" },
    "actions": [...],
    "enabled": true
  }
}
```

**Example:**
```bash
curl http://localhost:3000/api/rules/rule_1706946000
```

---

### 6. Create Rule

**Endpoint:** `POST /api/rules`

**Description:** Tạo rule automation mới

**Request Body:**
```json
{
  "name": "temp_high_alert",
  "trigger": {
    "type": "temperature",
    "value": 35
  },
  "actions": [
    {
      "deviceType": "light",
      "deviceId": "living-room",
      "command": {
        "power": true,
        "brightness": 100
      }
    }
  ],
  "enabled": true
}
```

**Parameters:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| name | string | ✅ | Tên rule (unique) |
| trigger.type | string | ✅ | Loại trigger: motion, gas, temperature, time |
| trigger.value | any | ❌ | Giá trị ngưỡng (cho temperature, gas) |
| actions | array | ✅ | Danh sách action cần thực hiện |
| actions[].deviceType | string | ✅ | light, camera, esp32 |
| actions[].deviceId | string | ✅ | Định danh thiết bị |
| actions[].command | object | ✅ | Lệnh (JSON) |
| enabled | boolean | ✅ | Kích hoạt rule? |

**Response:**
```json
{
  "success": true,
  "message": "Rule created successfully",
  "rule": {
    "id": "rule_1706946002",
    "name": "temp_high_alert",
    ...
  }
}
```

**Example:**
```bash
curl -X POST http://localhost:3000/api/rules \
  -H "Content-Type: application/json" \
  -d '{
    "name": "night_mode",
    "trigger": { "type": "time", "value": "22:00" },
    "actions": [
      {
        "deviceType": "light",
        "deviceId": "living-room",
        "command": { "power": false }
      }
    ],
    "enabled": true
  }'
```

---

### 7. Update Rule

**Endpoint:** `PUT /api/rules/:ruleId`

**Description:** Cập nhật rule hiện có

**Parameters:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| ruleId | string | ✅ | ID của rule (path param) |

**Request Body (partial):**
```json
{
  "enabled": false,
  "trigger": {
    "value": 40
  }
}
```

**Response:**
```json
{
  "success": true,
  "message": "Rule updated successfully"
}
```

**Example:**
```bash
curl -X PUT http://localhost:3000/api/rules/rule_1706946000 \
  -H "Content-Type: application/json" \
  -d '{ "enabled": false }'
```

---

### 8. Delete Rule

**Endpoint:** `DELETE /api/rules/:ruleId`

**Description:** Xóa rule

**Parameters:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| ruleId | string | ✅ | ID của rule (path param) |

**Response:**
```json
{
  "success": true,
  "message": "Rule deleted successfully"
}
```

**Example:**
```bash
curl -X DELETE http://localhost:3000/api/rules/rule_1706946000
```

---

### 9. Get System Health

**Endpoint:** `GET /api/rules/health/status`

**Description:** Lấy trạng thái sức khỏe của hệ thống

**Response:**
```json
{
  "rulesCount": 3,
  "rules": [
    {
      "id": "rule_1706946000",
      "name": "motion_activate_camera",
      "enabled": true
    },
    {
      "id": "rule_1706946001",
      "name": "gas_alert_emergency",
      "enabled": true
    },
    {
      "id": "rule_1706946002",
      "name": "temp_high_alert",
      "enabled": true
    }
  ],
  "status": "healthy"
}
```

**Example:**
```bash
curl http://localhost:3000/api/rules/health/status
```

---

## 🔌 WebSocket Events

### Connection

```javascript
const socket = io('http://localhost:3000');

socket.on('connect', () => {
  console.log('Connected to WebSocket');
});

socket.on('disconnect', () => {
  console.log('Disconnected from WebSocket');
});
```

### Ping/Pong Test

```javascript
socket.emit('ping', { timestamp: Date.now() });

socket.on('pong', (data) => {
  console.log('Pong:', data);
  // { timestamp: 1706946000000 }
});
```

---

### 📍 Device Status Changed

**Event:** `device:status_changed`

**When:** Thiết bị gửi cập nhật trạng thái mới (status/...)

**Data:**
```javascript
socket.on('device:status_changed', (data) => {
  // data = {
  //   deviceType: 'light',
  //   deviceId: 'living-room',
  //   resource: 'power',
  //   value: { power: true, brightness: 80 },
  //   timestamp: 1706946000000
  // }
});
```

**Example Scenarios:**
- Bật/tắt đèn từ app → UI cập nhật
- Nút nhấn ESP32 → backend broadcast → UI cập nhật
- Camera ghi hình → update trạng thái

---

### 📊 Device Telemetry

**Event:** `device:telemetry`

**When:** ESP32 gửi dữ liệu cảm biến định kỳ (telemetry/...)

**Data:**
```javascript
socket.on('device:telemetry', (data) => {
  // data = {
  //   deviceType: 'esp32',
  //   deviceId: 'esp32-main',
  //   data: {
  //     temperature: 22.5,
  //     humidity: 65
  //   },
  //   timestamp: 1706946000000
  // }
});
```

**Frequency:** Mỗi 5-10 giây từ DHT22 sensor

**Use Case:** Hiển thị realtime temperature/humidity graph

---

### ⚠️ Device Event

**Event:** `device:event`

**When:** Thiết bị phát hiện sự kiện (event/motion, event/gas)

**Data:**
```javascript
socket.on('device:event', (data) => {
  // data = {
  //   deviceType: 'esp32',
  //   deviceId: 'esp32-main',
  //   eventType: 'motion',  // or 'gas'
  //   data: {
  //     detected: true,
  //     ts: 1706946000000
  //   },
  //   timestamp: 1706946000000
  // }
});
```

**Event Types:**
| Type | Trigger | QoS | Action |
|------|---------|-----|--------|
| motion | PIR sensor | 1 | Backend kích hoạt camera |
| gas | Gas sensor > threshold | 1 | Broadcast alert |

---

### 🚨 Alert (Critical)

**Event:** `alert`

**When:** Hệ thống phát hiện tình huống khẩn cấp

**Data:**
```javascript
socket.on('alert', (data) => {
  // data = {
  //   alertType: 'GAS_CRITICAL',
  //   message: 'Critical gas level detected: 520 ppm',
  //   severity: 'critical',  // or 'warning', 'info'
  //   data: {
  //     deviceId: 'esp32-main',
  //     gasLevel: 520
  //   },
  //   timestamp: 1706946000000
  // }
});
```

**Alert Types:**
| Type | Severity | Action |
|------|----------|--------|
| GAS_CRITICAL | critical | 🚨 Tắt tất cả, phát hiệu báo động |
| MOTION_DETECTED | warning | ⚠️ Kích hoạt camera |
| TEMPERATURE_HIGH | warning | ⚠️ Cảnh báo nhiệt độ cao |
| TEMPERATURE_LOW | warning | ⚠️ Cảnh báo nhiệt độ thấp |

---

### 📡 System State

**Event:** `system:state`

**When:** Gửi định kỳ hoặc khi có thay đổi lớn

**Data:**
```javascript
socket.on('system:state', (data) => {
  // data = {
  //   state: {
  //     devices: { ... },
  //     rules: { ... },
  //     status: 'healthy'
  //   },
  //   timestamp: 1706946000000
  // }
});
```

---

## 📋 Trigger Types (for Rules)

| Type | Description | Value Example |
|------|-------------|----------------|
| **motion** | PIR phát hiện chuyển động | N/A |
| **gas** | Khí gas vượt ngưỡng | 500 (ppm) |
| **temperature** | Nhiệt độ vượt ngưỡng | 35 (°C) |
| **time** | Thời gian cụ thể | "22:00" |

---

## 🎬 Action Examples

### Turn on Light
```json
{
  "deviceType": "light",
  "deviceId": "living-room",
  "command": {
    "power": true,
    "brightness": 80,
    "color": "#FFFFFF"
  }
}
```

### Start Camera Recording
```json
{
  "deviceType": "camera",
  "deviceId": "esp32-cam-main",
  "command": {
    "action": "start",
    "duration": 30
  }
}
```

### Stop All Lights (Emergency)
```json
{
  "deviceType": "light",
  "deviceId": "all",
  "command": {
    "power": false
  }
}
```

---

## 📌 Common Use Cases

### 1. Mobile App Controls Light

```javascript
// Frontend: POST request
const response = await fetch('http://localhost:3000/api/devices/light/control', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    deviceId: 'living-room',
    power: true,
    brightness: 80
  })
});

// Backend: Publish MQTT
// home/light/living-room/command/power

// Device: Subscribe & execute
// → Publish status

// Backend: Receive & broadcast WebSocket
// device:status_changed event

// Frontend: UI updates realtime
socket.on('device:status_changed', (data) => {
  updateLightUI(data);
});
```

### 2. Motion Detection → Camera Recording

```
PIR phát hiện chuyển động
↓
ESP32 publish event/motion (QoS=1)
↓
Backend: device.service handleEvent()
↓
Backend: businessLogic.processMotionEvent()
↓
Backend: publish command/capture to camera
↓
ESP32-CAM: receive & start recording
↓
Backend: broadcast WebSocket alert
↓
Frontend: show alert + video stream
```

### 3. Gas Alert → Emergency Response

```
Gas sensor > 500 ppm
↓
ESP32 publish event/gas (QoS=1)
↓
Backend: iotGateway.broadcastAlert('GAS_CRITICAL')
↓
Backend: execute emergency rule (turn off all lights)
↓
Frontend: show critical alert (red screen)
↓
Sound alarm + send notification
```

---

## 🔄 Error Handling

### Device Not Responding

```json
{
  "success": false,
  "error": "Device not responding",
  "code": "DEVICE_TIMEOUT"
}
```

### Invalid Rule

```json
{
  "success": false,
  "error": "Invalid trigger type",
  "code": "INVALID_TRIGGER"
}
```

---

## 📊 Rate Limiting (Future)

- Commands: 10 per second per device
- Telemetry: 1 per second per device
- Rules: 5 per minute

---

## 🔐 Authentication (Future)

```javascript
// Client
const socket = io('http://localhost:3000', {
  auth: {
    token: 'your-jwt-token'
  }
});

// Header
Authorization: Bearer your-jwt-token
```

---

Generated: 2024-02-04
