import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { User } from '../../users/schemas/user.schema';
import { Post } from './post.schema';

export type SharedPostDocument = HydratedDocument<
  SharedPost & { createdAt: Date; updatedAt: Date }
>;

@Schema({ timestamps: true })
export class SharedPost {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true })
  senderId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: User.name, required: true })
  recipientId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: Post.name, required: true })
  postId: Types.ObjectId;
}

export const SharedPostSchema = SchemaFactory.createForClass(SharedPost);
SharedPostSchema.index({ recipientId: 1, createdAt: -1 });
SharedPostSchema.index({ postId: 1 });
