import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PostsController } from './posts.controller';
import { PostsService } from './posts.service';
import { Post, PostSchema } from './schemas/post.schema';
import { User, UserSchema } from '../users/schemas/user.schema';
import { SavedPost, SavedPostSchema } from './schemas/saved-post.schema';
import { SharedPost, SharedPostSchema } from './schemas/shared-post.schema';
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
      { name: User.name, schema: UserSchema },
      { name: SavedPost.name, schema: SavedPostSchema },
      { name: SharedPost.name, schema: SharedPostSchema },
      { name: Activity.name, schema: ActivitySchema },
    ]),
  ],
  controllers: [PostsController],
  providers: [PostsService, JwtAuthGuard],
})
export class PostsModule {}