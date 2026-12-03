import {
  Controller,
  Get,
  Query,
  Req,
  UseGuards,
  ForbiddenException,
} from '@nestjs/common';
import { StatsService } from './stats.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { AuthenticatedRequest } from '../auth/guards/jwt-auth.guard';

@Controller('stats')
@UseGuards(JwtAuthGuard)
export class StatsController {
  constructor(private readonly statsService: StatsService) {}

  @Get()
  getDashboard(
    @Query('days') days: string = '7',
    @Req() request: AuthenticatedRequest,
  ) {
    if (request.user.role !== 'administrador') {
      throw new ForbiddenException(
        'No tenés permisos para consultar las estadísticas',
      );
    }

    return this.statsService.getDashboard(Number(days));
  }
}