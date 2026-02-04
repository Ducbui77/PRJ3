import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import * as mqtt from 'mqtt';
import {
  MQTT_BROKER,
  MqttTopicBuilder,
  DEFAULT_QOS,
  MQTT_CHANNELS,
  DEFAULT_SCOPE,
} from './mqtt.constants';

export interface MqttMessage {
  topic: string;
  payload: Buffer;
  parsedPayload: Record<string, unknown>;
}

export interface TopicSubscription {
  pattern: string;
  callback: (message: MqttMessage) => void;
}

@Injectable()
export class MqttService implements OnModuleInit, OnModuleDestroy {
  private client: mqtt.MqttClient | null = null;

  private readonly logger = new Logger(MqttService.name);

  private subscriptions: Map<string, (message: MqttMessage) => void> =
    new Map();

  async onModuleInit() {
    await this.connect();
  }

  async onModuleDestroy() {
    await this.disconnect();
  }

  /**
   * Connect to MQTT Broker
   */
  private async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.client = mqtt.connect(MQTT_BROKER, {
        clientId: `backend-${Date.now()}`,
        clean: true,
        reconnectPeriod: 1000,
      });

      if (!this.client) {
        reject(new Error('Failed to create MQTT client'));
        return;
      }

      this.client.on('connect', () => {
        this.logger.log('✅ Connected to MQTT Broker');
        resolve();
      });

      this.client.on('error', (err: Error) => {
        this.logger.error('❌ MQTT Connection Error:', err.message);
        reject(err);
      });

      this.client.on('message', (topic: string, payload: Buffer) => {
        this.handleIncomingMessage(topic, payload);
      });

      this.client.on('disconnect', () => {
        this.logger.warn('⚠️  Disconnected from MQTT Broker');
      });
    });
  }

  /**
   * Disconnect from MQTT Broker
   */
  private async disconnect(): Promise<void> {
    return new Promise((resolve) => {
      if (this.client) {
        this.client.end(() => {
          this.logger.log('MQTT connection closed');
          resolve();
        });
      } else {
        resolve();
      }
    });
  }

  /**
   * Publish message to MQTT topic
   */
  async publish(
    deviceType: string,
    deviceId: string,
    channel: string,
    resource: string,
    payload: any,
  ): Promise<void> {
    const topic = MqttTopicBuilder.buildTopic(
      deviceType,
      deviceId,
      channel,
      resource,
      DEFAULT_SCOPE,
    );

    const qos = (DEFAULT_QOS[channel as keyof typeof DEFAULT_QOS] || 0) as
      | 0
      | 1
      | 2;
    const message = JSON.stringify(payload);

    return new Promise((resolve, reject) => {
      if (!this.client) {
        reject(new Error('MQTT Client not connected'));
        return;
      }

      this.client.publish(topic, message, { qos }, (err: any) => {
        if (err) {
          this.logger.error(`Failed to publish to ${topic}:`, err);
          const errorMsg =
            typeof err === 'object' && err !== null && 'message' in err
              ? String((err as Record<string, unknown>).message)
              : String(err);
          reject(new Error(errorMsg || 'MQTT publish failed'));
        } else {
          this.logger.debug(`📤 Published to ${topic}: ${message}`);
          resolve();
        }
      });
    });
  }

  /**
   * Subscribe to topic pattern with callback
   */
  subscribe(
    deviceType: string,
    deviceId: string,
    channel: string,
    resource: string,
    callback: (message: MqttMessage) => void,
  ): void {
    const topic = MqttTopicBuilder.buildTopic(
      deviceType,
      deviceId,
      channel,
      resource,
      DEFAULT_SCOPE,
    );

    const qos = (DEFAULT_QOS[channel as keyof typeof DEFAULT_QOS] || 0) as
      | 0
      | 1
      | 2;

    this.subscriptions.set(topic, callback);

    if (!this.client) {
      this.logger.error('MQTT Client not connected');
      return;
    }

    this.client.subscribe(topic, { qos }, (err: Error | null) => {
      if (err) {
        this.logger.error(`Failed to subscribe to ${topic}:`, err);
      } else {
        this.logger.log(`✅ Subscribed to: ${topic}`);
      }
    });
  }

  /**
   * Unsubscribe from topic
   */
  unsubscribe(topic: string): void {
    if (!this.client) {
      this.logger.error('MQTT Client not connected');
      return;
    }

    this.client.unsubscribe(topic, (err: any) => {
      if (err) {
        this.logger.error(`Failed to unsubscribe from ${topic}:`, err);
      } else {
        this.subscriptions.delete(topic);
        this.logger.log(`Unsubscribed from: ${topic}`);
      }
    });
  }

  /**
   * Handle incoming MQTT messages
   */
  private handleIncomingMessage(topic: string, payload: Buffer): void {
    try {
      const parsedPayload: Record<string, unknown> = JSON.parse(
        payload.toString(),
      ) as Record<string, unknown>;
      const message: MqttMessage = {
        topic,
        payload,
        parsedPayload,
      };

      // Find matching subscription
      for (const [pattern, callback] of this.subscriptions.entries()) {
        if (this.topicMatch(topic, pattern)) {
          this.logger.debug(`📥 Received message on ${topic}`);
          callback(message);
        }
      }
    } catch (error) {
      this.logger.error(`Failed to parse message from ${topic}:`, error);
    }
  }

  /**
   * Check if topic matches pattern (with wildcards)
   */
  private topicMatch(topic: string, pattern: string): boolean {
    const topicParts = topic.split('/');
    const patternParts = pattern.split('/');

    if (topicParts.length !== patternParts.length) return false;

    for (let i = 0; i < patternParts.length; i++) {
      const patternPart = patternParts[i];
      const topicPart = topicParts[i];

      if (patternPart === '+' || patternPart === '#') {
        continue;
      }

      if (patternPart !== topicPart) {
        return false;
      }
    }

    return true;
  }

  /**
   * Utility: Publish command
   */
  async publishCommand(
    deviceType: string,
    deviceId: string,
    resource: string,
    payload: any,
  ): Promise<void> {
    return this.publish(
      deviceType,
      deviceId,
      MQTT_CHANNELS.COMMAND,
      resource,
      payload,
    );
  }

  /**
   * Utility: Publish status
   */
  async publishStatus(
    deviceType: string,
    deviceId: string,
    resource: string,
    payload: any,
  ): Promise<void> {
    return this.publish(
      deviceType,
      deviceId,
      MQTT_CHANNELS.STATUS,
      resource,
      payload,
    );
  }
}
