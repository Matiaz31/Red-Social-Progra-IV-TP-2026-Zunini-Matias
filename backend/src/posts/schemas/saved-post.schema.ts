import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { User } from '../../users/schemas/user.schema';
import { Post } from './post.schema';

export type SavedPostDocument = HydratedDocument<
  SavedPost & { createdAt: Date; updatedAt: Date }
>;
@Schema({ timestamps: true })
export class SavedPost {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true })
  userId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: Post.name, required: true })
  postId: Types.ObjectId;
}

export const SavedPostSchema = SchemaFactory.createForClass(SavedPost);
SavedPostSchema.index({ userId: 1, postId: 1 }, { unique: true });
SavedPostSchema.index({ postId: 1 });
