import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

/**
 * Broadcast events
 */
export enum BroadcastEvent {
  DEVICE_STATUS_CHANGED = 'device:status_changed',
  DEVICE_TELEMETRY = 'device:telemetry',
  DEVICE_EVENT = 'device:event',
  ALERT = 'alert',
  SYSTEM_STATE = 'system:state',
}

@WebSocketGateway({
  cors: {
    origin: '*',
    credentials: true,
  },
  transports: ['websocket', 'polling'],
})
export class IoTGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer() server: Server;

  private logger: Logger = new Logger('IoTGateway');

  private connectedClients: Map<string, Socket> = new Map();

  afterInit() {
    this.logger.log('✅ WebSocket Gateway initialized');
  }

  handleConnection(client: Socket) {
    this.connectedClients.set(client.id, client);
    this.logger.log(
      `🟢 Client connected: ${client.id} (Total: ${this.connectedClients.size})`,
    );
  }

  handleDisconnect(client: Socket) {
    this.connectedClients.delete(client.id);
    this.logger.log(
      `🔴 Client disconnected: ${client.id} (Total: ${this.connectedClients.size})`,
    );
  }

  /**
   * Broadcast device status changed event
   * Gửi realtime khi thiết bị thay đổi trạng thái
   */
  broadcastDeviceStatusChanged(
    deviceType: string,
    deviceId: string,
    resource: string,
    value: Record<string, unknown>,
    timestamp: number = Date.now(),
  ): void {
    const message = {
      deviceType,
      deviceId,
      resource,
      value,
      timestamp,
    };

    this.server.emit(BroadcastEvent.DEVICE_STATUS_CHANGED, message);
    this.logger.debug(
      `📢 Broadcast device status: ${deviceType}/${deviceId}/${resource}`,
    );
  }

  /**
   * Broadcast telemetry data (cảm biến)
   */
  broadcastTelemetry(
    deviceType: string,
    deviceId: string,
    data: Record<string, any>,
    timestamp: number = Date.now(),
  ): void {
    const message = {
      deviceType,
      deviceId,
      data,
      timestamp,
    };

    this.server.emit(BroadcastEvent.DEVICE_TELEMETRY, message);
    this.logger.debug(`📊 Broadcast telemetry: ${deviceType}/${deviceId}`);
  }

  /**
   * Broadcast event (motion, gas alert, etc.)
   */
  broadcastEvent(
    deviceType: string,
    deviceId: string,
    eventType: string,
    data: Record<string, unknown>,
    timestamp: number = Date.now(),
  ): void {
    const message = {
      deviceType,
      deviceId,
      eventType,
      data,
      timestamp,
    };

    this.server.emit(BroadcastEvent.DEVICE_EVENT, message);
    this.logger.debug(
      `⚠️  Broadcast event: ${deviceType}/${deviceId}/${eventType}`,
    );
  }

  /**
   * Broadcast alert (khẩn cấp)
   */
  broadcastAlert(
    alertType: string,
    message: string,
    severity: 'info' | 'warning' | 'critical',
    data?: Record<string, any>,
  ): void {
    const alert = {
      alertType,
      message,
      severity,
      data,
      timestamp: Date.now(),
    };

    this.server.emit(BroadcastEvent.ALERT, alert);
    this.logger.warn(`🚨 Broadcast alert: ${alertType} - ${message}`);
  }

  /**
   * Broadcast toàn bộ system state
   */
  broadcastSystemState(state: Record<string, any>): void {
    this.server.emit(BroadcastEvent.SYSTEM_STATE, {
      state,
      timestamp: Date.now(),
    });
    this.logger.debug('📡 Broadcast system state');
  }

  /**
   * Get current connected clients count
   */
  getConnectedClientsCount(): number {
    return this.connectedClients.size;
  }

  /**
   * Test connection
   */
  @SubscribeMessage('ping')
  handlePing(client: Socket, data: any) {
    this.logger.log(`Ping from ${client.id}:`, data);
    client.emit('pong', { timestamp: Date.now() });
  }
}
