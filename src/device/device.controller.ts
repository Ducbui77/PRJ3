import { Controller, Post, Body, Get, Param } from '@nestjs/common';
import { DeviceService } from './device.service';
import { LightControlDto } from '../common/dto';

/**
 * Device Controller - REST API để điều khiển thiết bị
 */
@Controller('api/devices')
export class DeviceController {
  constructor(private deviceService: DeviceService) {}

  /**
   * POST /api/devices/light/control
   * Điều khiển đèn từ app
   */
  @Post('light/control')
  async controlLight(@Body() lightControl: LightControlDto) {
    await this.deviceService.controlLight(lightControl);
    return {
      success: true,
      message: `Light ${lightControl.deviceId} controlled`,
    };
  }

  /**
   * GET /api/devices/:deviceId/state
   * Lấy trạng thái của thiết bị
   */
  @Get(':deviceId/state')
  getDeviceState(@Param('deviceId') deviceId: string) {
    const state = this.deviceService.getDeviceState(deviceId);
    return {
      deviceId,
      state: state || {},
    };
  }

  /**
   * GET /api/devices/all/states
   * Lấy trạng thái của tất cả thiết bị
   */
  @Get('all/states')
  getAllDevicesState() {
    const states = this.deviceService.getAllDevicesState();
    return {
      devices: states,
    };
  }
}
