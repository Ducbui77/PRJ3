/**
 * Data Transfer Objects (DTOs)
 */

export class DeviceCommandDto {
  deviceType: string;
  deviceId: string;
  resource: string;
  value: any;
}

export class DeviceStatusDto {
  deviceType: string;
  deviceId: string;
  resource: string;
  value: any;
  timestamp: number;
}

export class EnvironmentTelemetryDto {
  temperature: number;
  humidity: number;
  timestamp: number;
}

export class GasEventDto {
  gasLevel: number;
  timestamp: number;
  threshold: number;
  alert: boolean;
}

export class MotionEventDto {
  detected: boolean;
  timestamp: number;
}

export class CameraCommandDto {
  action: 'start' | 'stop' | 'capture';
  duration?: number;
}

export class DeviceStateDto {
  deviceType: string;
  deviceId: string;
  status: Record<string, any>;
  lastUpdate: number;
}

/**
 * Light Control DTO
 */
export class LightControlDto {
  deviceId: string;
  power: boolean;
  brightness?: number; // 0-100
  color?: string; // hex color
}

/**
 * System Rule DTO
 */
export class SystemRuleDto {
  id?: string;
  name: string;
  trigger: {
    type: 'motion' | 'gas' | 'temperature' | 'time';
    value?: any;
  };
  actions: Array<{
    deviceType: string;
    deviceId: string;
    command: Record<string, any>;
  }>;
  enabled: boolean;
}
