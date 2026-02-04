/**
 * MQTT Topic Naming Convention
 * Format: <scope>/<device_type>/<device_id>/<channel>/<resource>
 */

export const MQTT_CHANNELS = {
  COMMAND: 'command',
  STATUS: 'status',
  TELEMETRY: 'telemetry',
  EVENT: 'event',
} as const;

export const DEVICE_TYPES = {
  LIGHT: 'light',
  ESP32: 'esp32',
  CAMERA: 'camera',
} as const;

export const RESOURCES = {
  POWER: 'power',
  ENVIRONMENT: 'environment',
  GAS: 'gas',
  MOTION: 'motion',
  CAPTURE: 'capture',
  STATUS: 'status',
} as const;

export const DEFAULT_SCOPE = 'home';
export const MQTT_BROKER = process.env.MQTT_BROKER || 'mqtt://localhost:1883';

/**
 * Topic builder helper
 */
export class MqttTopicBuilder {
  static buildTopic(
    deviceType: string,
    deviceId: string,
    channel: string,
    resource: string,
    scope: string = DEFAULT_SCOPE,
  ): string {
    return `${scope}/${deviceType}/${deviceId}/${channel}/${resource}`;
  }

  static parseCommand(topic: string) {
    const parts = topic.split('/');
    if (parts.length !== 5) return null;
    return {
      scope: parts[0],
      deviceType: parts[1],
      deviceId: parts[2],
      channel: parts[3],
      resource: parts[4],
    };
  }
}

/**
 * QoS Levels
 */
export const QOS_LEVELS = {
  AT_MOST_ONCE: 0,
  AT_LEAST_ONCE: 1,
  EXACTLY_ONCE: 2,
} as const;

// Default QoS for different channels
export const DEFAULT_QOS = {
  [MQTT_CHANNELS.COMMAND]: QOS_LEVELS.AT_LEAST_ONCE,
  [MQTT_CHANNELS.STATUS]: QOS_LEVELS.AT_MOST_ONCE,
  [MQTT_CHANNELS.TELEMETRY]: QOS_LEVELS.AT_MOST_ONCE,
  [MQTT_CHANNELS.EVENT]: QOS_LEVELS.AT_LEAST_ONCE, // High priority for events
} as const;
