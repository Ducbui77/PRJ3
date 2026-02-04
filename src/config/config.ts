import * as dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',

  mqtt: {
    broker: process.env.MQTT_BROKER || 'mqtt://localhost:1883',
    clientId: process.env.MQTT_CLIENT_ID || 'backend-iot-system',
  },

  system: {
    gasAlertThreshold: parseInt(process.env.GAS_ALERT_THRESHOLD || '500', 10),
    temperatureHighThreshold: parseInt(
      process.env.TEMPERATURE_HIGH_THRESHOLD || '35',
      10,
    ),
    temperatureLowThreshold: parseInt(
      process.env.TEMPERATURE_LOW_THRESHOLD || '15',
      10,
    ),
    motionCameraDuration: parseInt(process.env.MOTION_CAMERA_DURATION || '30', 10),
  },

  logging: {
    level: process.env.LOG_LEVEL || 'debug',
  },
};

export default config;
