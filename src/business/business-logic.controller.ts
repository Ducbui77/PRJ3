import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
} from '@nestjs/common';
import { BusinessLogicService } from './business-logic.service';
import { SystemRuleDto } from '../common/dto';

/**
 * Business Logic Controller - API để quản lý rules
 */
@Controller('api/rules')
export class BusinessLogicController {
  constructor(private businessLogicService: BusinessLogicService) {}

  /**
   * POST /api/rules
   * Tạo rule mới
   */
  @Post()
  createRule(@Body() rule: SystemRuleDto) {
    this.businessLogicService.createRule(rule);
    return {
      success: true,
      message: 'Rule created successfully',
      rule,
    };
  }

  /**
   * GET /api/rules
   * Lấy tất cả rules
   */
  @Get()
  getAllRules() {
    const rules = this.businessLogicService.getAllRules();
    return {
      total: rules.length,
      rules,
    };
  }

  /**
   * GET /api/rules/:ruleId
   * Lấy chi tiết rule
   */
  @Get(':ruleId')
  getRule(@Param('ruleId') ruleId: string) {
    const rule = this.businessLogicService.getRule(ruleId);
    return {
      rule: rule || null,
    };
  }

  /**
   * PUT /api/rules/:ruleId
   * Cập nhật rule
   */
  @Put(':ruleId')
  updateRule(
    @Param('ruleId') ruleId: string,
    @Body() updates: Partial<SystemRuleDto>,
  ) {
    this.businessLogicService.updateRule(ruleId, updates);
    return {
      success: true,
      message: 'Rule updated successfully',
    };
  }

  /**
   * DELETE /api/rules/:ruleId
   * Xóa rule
   */
  @Delete(':ruleId')
  deleteRule(@Param('ruleId') ruleId: string) {
    const deleted = this.businessLogicService.deleteRule(ruleId);
    return {
      success: deleted,
      message: deleted ? 'Rule deleted successfully' : 'Rule not found',
    };
  }

  /**
   * GET /api/rules/health/status
   * Lấy trạng thái hệ thống
   */
  @Get('health/status')
  getSystemHealth() {
    return this.businessLogicService.getSystemHealth();
  }
}
