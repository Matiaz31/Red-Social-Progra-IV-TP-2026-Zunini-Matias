import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PostsController } from './posts.controller';
import { PostsService } from './posts.service';
import { Post, PostSchema } from './schemas/post.schema';
import { AuthModule } from '../auth/auth.module';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CloudinaryModule } from '../cloudinary/cloudinary.module';
import { CommentsModule } from '../comments/comments.module';
import { Activity, ActivitySchema } from '../activity/schemas/activity.schema';

@Module({
  imports: [
    AuthModule, CloudinaryModule, CommentsModule,
    MongooseModule.forFeature([
      { name: Post.name, schema: PostSchema },
      { name: Activity.name, schema: ActivitySchema },
    ]),
  ],
  controllers: [PostsController],
  providers: [PostsService, JwtAuthGuard],
})
export class PostsModule {}