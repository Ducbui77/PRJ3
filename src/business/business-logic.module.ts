import { Module } from '@nestjs/common';
import { BusinessLogicService } from './business-logic.service';
import { BusinessLogicController } from './business-logic.controller';
import { IoTGateway } from '../gateway/iot.gateway';

@Module({
  providers: [BusinessLogicService, IoTGateway],
  controllers: [BusinessLogicController],
  exports: [BusinessLogicService],
})
export class BusinessLogicModule {}
