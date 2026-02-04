import { Injectable, Logger } from '@nestjs/common';
import { MqttService } from '../mqtt/mqtt.service';
import { IoTGateway } from '../gateway/iot.gateway';
import { SystemRuleDto } from '../common/dto';
import { DEVICE_TYPES } from '../mqtt/mqtt.constants';

/**
 * Business Logic Service
 * Xử lý các rule, automation và logic phức tạp của hệ thống
 */
@Injectable()
export class BusinessLogicService {
  private readonly logger = new Logger(BusinessLogicService.name);
  private rules: Map<string, SystemRuleDto> = new Map();

  // Threshold values
  private readonly GAS_ALERT_THRESHOLD = 500;
  private readonly TEMPERATURE_HIGH_THRESHOLD = 35;
  private readonly TEMPERATURE_LOW_THRESHOLD = 15;

  constructor(
    private mqttService: MqttService,
    private iotGateway: IoTGateway,
  ) {
    this.initializeDefaultRules();
  }

  /**
   * Initialize default system rules
   */
  private initializeDefaultRules(): void {
    this.logger.log('⚙️  Initializing business logic rules...');

    // Rule 1: Motion → Activate camera
    this.createRule({
      name: 'motion_activate_camera',
      trigger: {
        type: 'motion',
      },
      actions: [
        {
          deviceType: DEVICE_TYPES.CAMERA,
          deviceId: 'esp32-cam-main',
          command: {
            action: 'start',
            duration: 30,
          },
        },
        {
          deviceType: DEVICE_TYPES.LIGHT,
          deviceId: 'hallway-light',
          command: {
            power: true,
            brightness: 80,
          },
        },
      ],
      enabled: true,
    });

    // Rule 2: Gas alert → Turn off all
    this.createRule({
      name: 'gas_alert_emergency',
      trigger: {
        type: 'gas',
        value: this.GAS_ALERT_THRESHOLD,
      },
      actions: [
        {
          deviceType: DEVICE_TYPES.LIGHT,
          deviceId: 'living-room',
          command: {
            power: false,
          },
        },
        {
          deviceType: DEVICE_TYPES.LIGHT,
          deviceId: 'hallway-light',
          command: {
            power: false,
          },
        },
      ],
      enabled: true,
    });

    // Rule 3: High temperature → Alert
    this.createRule({
      name: 'temp_high_alert',
      trigger: {
        type: 'temperature',
        value: this.TEMPERATURE_HIGH_THRESHOLD,
      },
      actions: [],
      enabled: true,
    });

    this.logger.log('✅ Business logic rules initialized');
  }

  /**
   * Create/Register a new rule
   */
  createRule(rule: SystemRuleDto): void {
    const ruleId = rule.id || `rule_${Date.now()}`;
    this.rules.set(ruleId, { ...rule, id: ruleId });
    this.logger.log(`✅ Rule created: ${rule.name}`);
  }

  /**
   * Get rule by ID
   */
  getRule(ruleId: string): SystemRuleDto | undefined {
    return this.rules.get(ruleId);
  }

  /**
   * Get all rules
   */
  getAllRules(): SystemRuleDto[] {
    return Array.from(this.rules.values());
  }

  /**
   * Update rule
   */
  updateRule(ruleId: string, updates: Partial<SystemRuleDto>): void {
    const rule = this.rules.get(ruleId);
    if (rule) {
      this.rules.set(ruleId, { ...rule, ...updates });
      this.logger.log(`✅ Rule updated: ${ruleId}`);
    }
  }

  /**
   * Delete rule
   */
  deleteRule(ruleId: string): boolean {
    const result = this.rules.delete(ruleId);
    if (result) {
      this.logger.log(`✅ Rule deleted: ${ruleId}`);
    }
    return result;
  }

  /**
   * Execute actions of a rule
   * Thực thi các action của một rule
   */
  private async executeRuleActions(
    actions: SystemRuleDto['actions'],
  ): Promise<void> {
    for (const action of actions) {
      try {
        await this.mqttService.publishCommand(
          action.deviceType,
          action.deviceId,
          Object.keys(action.command)[0], // resource name
          action.command,
        );

        this.logger.log(
          `✅ Action executed: ${action.deviceType}/${action.deviceId}`,
        );
      } catch (error) {
        this.logger.error(
          `Failed to execute action on ${action.deviceType}/${action.deviceId}:`,
          error,
        );
      }
    }
  }

  /**
   * Process motion event
   * Xử lý sự kiện chuyển động
   */
  async processMotionEvent(deviceId: string, detected: boolean): Promise<void> {
    if (!detected) return;

    this.logger.warn(`⚠️  Motion event from ${deviceId}`);

    // Find and execute motion rules
    for (const rule of this.rules.values()) {
      if (rule.enabled && rule.trigger.type === 'motion') {
        this.logger.log(`Executing rule: ${rule.name}`);
        await this.executeRuleActions(rule.actions);
      }
    }
  }

  /**
   * Process gas event
   * Xử lý sự kiện phát hiện khí gas
   */
  async processGasEvent(deviceId: string, gasLevel: number): Promise<void> {
    if (gasLevel > this.GAS_ALERT_THRESHOLD) {
      this.logger.error(`🚨 GAS ALERT! Level: ${gasLevel}`);

      // Send alert
      this.iotGateway.broadcastAlert(
        'GAS_CRITICAL',
        `Critical gas level detected: ${gasLevel} ppm`,
        'critical',
        { deviceId, gasLevel },
      );

      // Execute emergency rules
      for (const rule of this.rules.values()) {
        if (rule.enabled && rule.trigger.type === 'gas') {
          this.logger.log(`Executing emergency rule: ${rule.name}`);
          await this.executeRuleActions(rule.actions);
        }
      }
    }
  }

  /**
   * Process temperature telemetry
   * Xử lý dữ liệu nhiệt độ từ DHT22
   */
  processTelemetry(
    deviceId: string,
    data: { temperature?: number; humidity?: number },
  ): void {
    if (data.temperature !== undefined) {
      this.logger.debug(
        `🌡️  Temp: ${data.temperature}°C, Humidity: ${data.humidity}%`,
      );

      // Check temperature thresholds
      if (data.temperature > this.TEMPERATURE_HIGH_THRESHOLD) {
        this.logger.warn(
          `⚠️  High temperature detected: ${data.temperature}°C`,
        );
        this.iotGateway.broadcastAlert(
          'TEMPERATURE_HIGH',
          `High temperature: ${data.temperature}°C`,
          'warning',
          data,
        );
      } else if (data.temperature < this.TEMPERATURE_LOW_THRESHOLD) {
        this.logger.warn(`⚠️  Low temperature detected: ${data.temperature}°C`);
        this.iotGateway.broadcastAlert(
          'TEMPERATURE_LOW',
          `Low temperature: ${data.temperature}°C`,
          'warning',
          data,
        );
      }
    }
  }

  /**
   * Get system health status
   */
  getSystemHealth(): {
    rulesCount: number;
    rules: SystemRuleDto[];
    status: 'healthy' | 'warning' | 'critical';
  } {
    const rules = this.getAllRules();
    const enabledRules = rules.filter((r) => r.enabled);

    return {
      rulesCount: enabledRules.length,
      rules: enabledRules,
      status: enabledRules.length > 0 ? 'healthy' : 'warning',
    };
  }
}
