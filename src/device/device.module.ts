import { Module } from '@nestjs/common';
import { DeviceService } from './device.service';
import { DeviceController } from './device.controller';
import { IoTGateway } from '../gateway/iot.gateway';

@Module({
  providers: [DeviceService, IoTGateway],
  controllers: [DeviceController],
  exports: [DeviceService],
})
export class DeviceModule {}
