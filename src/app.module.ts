import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { MqttModule } from './mqtt/mqtt.module';
import { DeviceModule } from './device/device.module';
import { BusinessLogicModule } from './business/business-logic.module';
import { IoTGateway } from './gateway/iot.gateway';

@Module({
  imports: [MqttModule, DeviceModule, BusinessLogicModule],
  controllers: [AppController],
  providers: [AppService, IoTGateway],
})
export class AppModule {}
