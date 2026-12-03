import {
  Controller, Get, Param, Req, Delete, Put, UseGuards,
  ForbiddenException, Patch, Body, Post,
} from '@nestjs/common';
import { CreateAdminUserDto } from './dto/create-admin-user.dto';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { AuthenticatedRequest } from '../auth/guards/jwt-auth.guard';
import { UpdateAdminUserDto } from './dto/update-admin-user.dto';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  private checkAdmin(request: AuthenticatedRequest) {
    if (request.user.role !== 'administrador') {
      throw new ForbiddenException('No tenés permisos para administrar usuarios');
    }
  }

  @Get('share-options')
  findShareOptions(@Req() request: AuthenticatedRequest) {
    return this.usersService.findShareOptions(request.user.userId);
  }

  @Get()
  findAll(@Req() request: AuthenticatedRequest) {
    this.checkAdmin(request);
    return this.usersService.findAll();
  }

  @Get(':id/public')
  findPublicProfile(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.usersService.findPublicProfile(id, request.user.userId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    this.checkAdmin(request);
    return this.usersService.findById(id);
  }

  @Post()
  create(@Body() userData: CreateAdminUserDto, @Req() request: AuthenticatedRequest) {
    this.checkAdmin(request);
    return this.usersService.createAdminUser(userData);
  }

  @Put(':id')
  update(
    @Param('id') id: string,
    @Body() userData: UpdateAdminUserDto,
    @Req() request: AuthenticatedRequest,
  ) {
    this.checkAdmin(request);
    return this.usersService.updateAdminUser(id, userData);
  }

  @Patch(':id/restore')
  restore(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    this.checkAdmin(request);
    return this.usersService.setActive(id, true);
  }

  @Delete(':id')
  deactivate(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    this.checkAdmin(request);
    return this.usersService.setActive(id, false);
  }
}