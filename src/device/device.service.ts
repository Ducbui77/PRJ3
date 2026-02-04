import { Injectable, Logger } from '@nestjs/common';
import { MqttService, MqttMessage } from '../mqtt/mqtt.service';
import { IoTGateway } from '../gateway/iot.gateway';
import { LightControlDto } from '../common/dto';
import { MQTT_CHANNELS, DEVICE_TYPES, RESOURCES } from '../mqtt/mqtt.constants';

/**
 * Device Service - Điều khiển thiết bị qua MQTT
 */
@Injectable()
export class DeviceService {
  private readonly logger = new Logger(DeviceService.name);
  private deviceStates: Map<string, Record<string, any>> = new Map();

  constructor(
    private mqttService: MqttService,
    private iotGateway: IoTGateway,
  ) {
    this.initializeSubscriptions();
  }

  /**
   * Initialize MQTT subscriptions
   */
  private initializeSubscriptions(): void {
    this.logger.log('🔌 Initializing MQTT subscriptions...');

    // Subscribe to all status updates
    this.mqttService.subscribe(
      '+', // all device types
      '+', // all device ids
      MQTT_CHANNELS.STATUS,
      '+', // all resources
      (message) => this.handleStatusUpdate(message),
    );

    // Subscribe to all telemetry data
    this.mqttService.subscribe(
      '+',
      '+',
      MQTT_CHANNELS.TELEMETRY,
      '+',
      (message) => this.handleTelemetry(message),
    );

    // Subscribe to all events
    this.mqttService.subscribe('+', '+', MQTT_CHANNELS.EVENT, '+', (message) =>
      this.handleEvent(message),
    );

    this.logger.log('✅ MQTT subscriptions initialized');
  }

  /**
   * Control light - Bật/Tắt đèn từ app
   */
  async controlLight(lightControl: LightControlDto): Promise<void> {
    try {
      await this.mqttService.publishCommand(
        DEVICE_TYPES.LIGHT,
        lightControl.deviceId,
        RESOURCES.POWER,
        {
          power: lightControl.power,
          brightness: lightControl.brightness || 100,
          color: lightControl.color || '#FFFFFF',
          timestamp: Date.now(),
        },
      );

      this.logger.log(
        `💡 Light command sent: ${lightControl.deviceId} - Power: ${lightControl.power}`,
      );
    } catch (error) {
      this.logger.error('Failed to control light:', error);
      throw error;
    }
  }

  /**
   * Get device state
   */
  getDeviceState(deviceId: string): Record<string, any> | null {
    return this.deviceStates.get(deviceId) || null;
  }

  /**
   * Get all devices state
   */
  getAllDevicesState(): Record<string, Record<string, any>> {
    const allStates: Record<string, Record<string, any>> = {};
    this.deviceStates.forEach((state, deviceId) => {
      allStates[deviceId] = state;
    });
    return allStates;
  }

  /**
   * Handle incoming status updates
   * Thiết bị → Backend: status update
   */
  private handleStatusUpdate(message: MqttMessage): void {
    const { topic, parsedPayload } = message;
    const parts = topic.split('/');
    const deviceType = parts[1] || '';
    const deviceId = parts[2] || '';
    const resource = parts[4] || '';

    const deviceKey = `${deviceType}:${deviceId}`;
    const currentState = this.deviceStates.get(deviceKey) || {};
    currentState[resource] = parsedPayload;
    currentState.lastUpdate = Date.now();

    this.deviceStates.set(deviceKey, currentState);

    this.logger.log(`📍 Status received: ${deviceKey}/${resource}`);

    // Broadcast to UI
    this.iotGateway.broadcastDeviceStatusChanged(
      deviceType,
      deviceId,
      resource,
      parsedPayload,
    );
  }

  /**
   * Handle telemetry data from sensors
   * Thiết bị → Backend: cảm biến DHT22, etc.
   */
  private handleTelemetry(message: MqttMessage): void {
    const { topic, parsedPayload } = message;
    const parts = topic.split('/');
    const deviceType = parts[1] || '';
    const deviceId = parts[2] || '';
    const resource = parts[4] || '';

    this.logger.debug(
      `📊 Telemetry: ${deviceType}/${deviceId}/${resource}`,
      parsedPayload,
    );

    // Broadcast to UI
    this.iotGateway.broadcastTelemetry(deviceType, deviceId, parsedPayload);
  }

  /**
   * Handle events (motion, gas alert, etc.)
   * Thiết bị → Backend: sự kiện
   */
  private handleEvent(message: MqttMessage): void {
    const { topic, parsedPayload } = message;
    const parts = topic.split('/');
    const deviceType = parts[1] || '';
    const deviceId = parts[2] || '';
    const resource = parts[4] || ''; // motion, gas, etc.

    this.logger.warn(
      `⚠️  Event: ${deviceType}/${deviceId}/${resource}`,
      parsedPayload,
    );

    // Broadcast event to UI
    this.iotGateway.broadcastEvent(
      deviceType,
      deviceId,
      resource,
      parsedPayload,
    );

    // Handle specific events
    if (resource === RESOURCES.MOTION) {
      void this.handleMotionDetected(deviceId, parsedPayload);
    } else if (resource === RESOURCES.GAS) {
      this.handleGasAlert(deviceId, parsedPayload);
    }
  }

  /**
   * Handle motion detection
   * PIR phát hiện chuyển động → kích hoạt camera
   */
  private async handleMotionDetected(
    deviceId: string,
    data: Record<string, unknown>,
  ): Promise<void> {
    const detected = (data.detected as boolean) || false;
    if (!detected) return;

    this.logger.warn(`🚨 Motion detected by ${deviceId}`);

    // Broadcast alert
    this.iotGateway.broadcastAlert(
      'MOTION_DETECTED',
      `Motion detected by ${deviceId}`,
      'warning',
      data,
    );

    // Apply rule: Motion → Start camera
    // Backend publish command to camera
    try {
      await this.mqttService.publishCommand(
        DEVICE_TYPES.CAMERA,
        'esp32-cam-main',
        RESOURCES.CAPTURE,
        {
          action: 'start',
          duration: 30, // Record for 30 seconds
          timestamp: Date.now(),
        },
      );

      this.logger.log('📹 Camera activation command sent due to motion');
    } catch (error) {
      this.logger.error('Failed to activate camera:', error);
    }
  }

  /**
   * Handle gas alert
   */
  private handleGasAlert(
    deviceId: string,
    data: Record<string, unknown>,
  ): void {
    const alert = (data.alert as boolean) || false;
    const gasLevel = (data.gasLevel as number) || 0;
    const threshold = (data.threshold as number) || 500;

    if (alert || gasLevel > threshold) {
      this.logger.error(
        `🚨 GAS ALERT! Level: ${gasLevel}, Threshold: ${threshold}`,
      );

      // Broadcast critical alert
      this.iotGateway.broadcastAlert(
        'GAS_ALERT',
        `High gas level detected: ${gasLevel}`,
        'critical',
        data,
      );
    }
  }
}
