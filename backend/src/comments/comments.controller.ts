import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { AuthenticatedRequest } from '../auth/guards/jwt-auth.guard';
import { CommentsService } from './comments.service';
import { CreateCommentDto } from './dto/create-comment.dto';

@Controller()
@UseGuards(JwtAuthGuard)
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Get('posts/:postId/comments')
  findByPost(
    @Param('postId') postId: string,
    @Query('offset') offset?: string,
    @Query('limit') limit?: string,
  ) {
    return this.commentsService.findByPost(
      postId,
      offset === undefined ? 0 : Number(offset),
      limit === undefined ? 10 : Number(limit),
    );
  }

  @Post('posts/:postId/comments')
  create(
    @Param('postId') postId: string,
    @Body() createCommentDto: CreateCommentDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.commentsService.create(
      postId,
      request.user.userId,
      createCommentDto.message,
    );
  }

  @Put('comments/:commentId')
  update(
    @Param('commentId') commentId: string,
    @Body() createCommentDto: CreateCommentDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.commentsService.update(
      commentId,
      request.user.userId,
      createCommentDto.message,
    );
  }
}