import {
  BadRequestException, Body, Controller, Delete, Get, Param, Post,
  Query, Req, UploadedFile, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { PostsService } from './posts.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { AuthenticatedRequest } from '../auth/guards/jwt-auth.guard';
import { CreatePostDto } from './dto/create-post.dto';
import { SharePostDto } from './dto/share-post.dto';
import type { UploadedFile as PostImageFile } from '../cloudinary/cloudinary.service';

@Controller('posts')
@UseGuards(JwtAuthGuard)
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Post()
  @UseInterceptors(FileInterceptor('image'))
  create(
    @Body() createPostDto: CreatePostDto,
    @Req() request: AuthenticatedRequest,
    @UploadedFile() file?: PostImageFile,
  ) {
    if (file) {
      if (!file.mimetype.startsWith('image/')) throw new BadRequestException('El archivo debe ser una imagen');
      if (file.size > 5 * 1024 * 1024) throw new BadRequestException('La imagen no puede superar los 5 MB');
    }
    return this.postsService.create(createPostDto, request.user.userId, file);
  }

  @Get()
  findAll(
    @Query('sortBy') sortBy: 'date' | 'likes' | 'saves' | 'shares' = 'date',
    @Query('offset') offset = '0',
    @Query('limit') limit = '10',
    @Query('userId') userId?: string,
    @Req() request?: AuthenticatedRequest,
  ) {
    return this.postsService.findAll(sortBy, Number(offset), Number(limit), userId, request?.user.userId);
  }

  @Post(':id/save')
  save(@Param('id') postId: string, @Req() request: AuthenticatedRequest) {
    return this.postsService.save(postId, request.user.userId);
  }

  @Post(':id/unsave')
  unsave(@Param('id') postId: string, @Req() request: AuthenticatedRequest) {
    return this.postsService.unsave(postId, request.user.userId);
  }

  @Get('saved')
  findSaved(@Req() request: AuthenticatedRequest) {
    return this.postsService.findSaved(request.user.userId);
  }

  @Post(':id/share')
  share(
    @Param('id') postId: string,
    @Body() dto: SharePostDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.postsService.share(postId, request.user.userId, dto.recipientId);
  }

  @Get('shared')
  findShared(@Req() request: AuthenticatedRequest) {
    return this.postsService.findShared(request.user.userId);
  }

  @Post(':id/like')
  like(@Param('id') postId: string, @Req() request: AuthenticatedRequest) {
    return this.postsService.like(postId, request.user.userId);
  }

  @Delete(':id/like')
  unlike(@Param('id') postId: string, @Req() request: AuthenticatedRequest) {
    return this.postsService.unlike(postId, request.user.userId);
  }

  @Delete(':id')
  remove(@Param('id') postId: string, @Req() request: AuthenticatedRequest) {
    return this.postsService.remove(postId, request.user.userId, request.user.role);
  }
}