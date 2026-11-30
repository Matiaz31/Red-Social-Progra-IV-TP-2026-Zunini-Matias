import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { User } from '../../users/schemas/user.schema';
import { Post } from '../../posts/schemas/post.schema';

export type ActivityDocument = HydratedDocument<Activity>;

@Schema({ timestamps: true })
export class Activity {
  @Prop({ required: true, enum: ['login', 'profile_visit', 'like'] })
  type: 'login' | 'profile_visit' | 'like';

  // Usuario que realizó la acción.
  @Prop({ type: Types.ObjectId, ref: User.name, required: true })
  userId: Types.ObjectId;

  // Usuario cuyo perfil fue visitado.
  @Prop({ type: Types.ObjectId, ref: User.name })
  targetUserId?: Types.ObjectId;

  // Publicación a la que se le dio me gusta.
  @Prop({ type: Types.ObjectId, ref: Post.name })
  postId?: Types.ObjectId;
}

export const ActivitySchema = SchemaFactory.createForClass(Activity);
ActivitySchema.index({ type: 1, createdAt: -1 });
ActivitySchema.index({ type: 1, userId: 1, createdAt: -1 });
ActivitySchema.index({ type: 1, targetUserId: 1, createdAt: -1 });
