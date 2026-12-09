import {
  Injectable, NotFoundException, ForbiddenException, ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Post, PostDocument } from './schemas/post.schema';
import { User, UserDocument } from '../users/schemas/user.schema';
import { SavedPost, SavedPostDocument } from './schemas/saved-post.schema';
import { SharedPost, SharedPostDocument } from './schemas/shared-post.schema';
import { CreatePostDto } from './dto/create-post.dto';
import { CloudinaryService, UploadedFile } from '../cloudinary/cloudinary.service';
import { CommentsService } from '../comments/comments.service';
import { Activity, ActivityDocument } from '../activity/schemas/activity.schema';

@Injectable()
export class PostsService {
  constructor(
    @InjectModel(Post.name) private readonly postModel: Model<PostDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(SavedPost.name) private readonly savedPostModel: Model<SavedPostDocument>,
    @InjectModel(SharedPost.name) private readonly sharedPostModel: Model<SharedPostDocument>,
    @InjectModel(Activity.name) private readonly activityModel: Model<ActivityDocument>,
    private readonly cloudinaryService: CloudinaryService,
    private readonly commentsService: CommentsService,
  ) {}

  async create(createPostDto: CreatePostDto, userId: string, file?: UploadedFile) {
    let image = '';
    if (file) {
      const uploadResult = await this.cloudinaryService.uploadImage(file, 'red-social/publications');
      image = uploadResult.secure_url;
    }
    const post = await this.postModel.create({ ...createPostDto, userId: new Types.ObjectId(userId), image });
    return { message: 'Publicación creada correctamente', post };
  }

  async findAll(
    sortBy: 'date' | 'likes' | 'saves' | 'shares' = 'date',
    offset = 0,
    limit = 10,
    userId?: string,
    viewerId?: string,
  ) {
    if (!Number.isInteger(offset) || offset < 0) throw new BadRequestException('El offset no es válido');
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new BadRequestException('El limit debe estar entre 1 y 100');
    if (!['date', 'likes', 'saves', 'shares'].includes(sortBy)) throw new BadRequestException('El criterio de ordenamiento no es válido');

    const filter: Record<string, unknown> = { isActive: true };
    if (userId) {
      if (!Types.ObjectId.isValid(userId)) throw new BadRequestException('El identificador del usuario no es válido');
      filter.userId = new Types.ObjectId(userId);
    }

    const sort: Record<string, 1 | -1> = sortBy === 'likes'
      ? { likesCount: -1, createdAt: -1 }
      : sortBy === 'saves' ? { savesCount: -1, createdAt: -1 }
      : sortBy === 'shares' ? { sharesCount: -1, createdAt: -1 }
      : { createdAt: -1 };

    const [result] = await this.postModel.aggregate([
      { $match: filter },
      { $lookup: { from: 'savedposts', localField: '_id', foreignField: 'postId', as: 'savedRecords' } },
      { $lookup: { from: 'sharedposts', localField: '_id', foreignField: 'postId', as: 'sharedRecords' } },
      { $addFields: {
        likesCount: { $size: { $ifNull: ['$likes', []] } },
        savesCount: { $size: '$savedRecords' },
        sharesCount: { $size: '$sharedRecords' },
        isSaved: viewerId ? { $in: [new Types.ObjectId(viewerId), '$savedRecords.userId'] } : false,
      } },
      { $facet: {
        data: [
          { $sort: sort }, { $skip: offset }, { $limit: limit },
          { $lookup: { from: 'users', localField: 'userId', foreignField: '_id', as: 'author' } },
          { $unwind: { path: '$author', preserveNullAndEmptyArrays: true } },
          { $addFields: { authorUsername: '$author.username', authorProfileImage: '$author.profileImage' } },
          { $project: { author: 0, savedRecords: 0, sharedRecords: 0 } },
        ],
        total: [{ $count: 'count' }],
      } },
    ]);

    const posts: any[] = result?.data ?? [];
    if (viewerId && posts.length > 0) {
      const comments = await this.commentsService.findByPostIds(posts.map(post => post._id.toString()));
      const commentsByPost = new Map<string, typeof comments>();
      for (const comment of comments) {
        const id = comment.postId.toString();
        if (!commentsByPost.has(id)) commentsByPost.set(id, []);
        commentsByPost.get(id)!.push(comment);
      }
      for (const post of posts) post.comments = commentsByPost.get(post._id.toString()) ?? [];
    }
    return { posts, total: result?.total[0]?.count ?? 0, offset, limit };
  }

  private validatePostId(postId: string) {
    if (!Types.ObjectId.isValid(postId)) throw new BadRequestException('El identificador de la publicación no es válido');
  }

  async save(postId: string, userId: string) {
    this.validatePostId(postId);
    const post = await this.postModel.exists({ _id: postId, isActive: true });
    if (!post) throw new NotFoundException('Publicación no encontrada');
    try {
      await this.savedPostModel.create({ postId: new Types.ObjectId(postId), userId: new Types.ObjectId(userId) });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) throw new ConflictException('La publicación ya está guardada');
      throw error;
    }
    return { message: 'Publicación guardada correctamente' };
  }

  async unsave(postId: string, userId: string) {
    this.validatePostId(postId);
    const deleted = await this.savedPostModel.findOneAndDelete({
      postId: new Types.ObjectId(postId), userId: new Types.ObjectId(userId),
    });
    if (deleted) return { message: 'Publicación quitada de guardados' };
    const post = await this.postModel.exists({ _id: postId, isActive: true });
    if (!post) throw new NotFoundException('Publicación no encontrada');
    throw new NotFoundException('La publicación no estaba guardada');
  }

  async findSaved(userId: string) {
    const records = await this.savedPostModel.find({ userId: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .populate({ path: 'postId', match: { isActive: true }, populate: { path: 'userId', select: 'username profileImage firstName lastName' } })
      .exec();
    return records.filter(record => record.postId).map(record => ({
      savedAt: record.createdAt, post: record.postId,
    }));
  }

  async share(postId: string, senderId: string, recipientId: string) {
    this.validatePostId(postId);
    if (!Types.ObjectId.isValid(recipientId)) throw new BadRequestException('El identificador del destinatario no es válido');
    const post = await this.postModel.exists({ _id: postId, isActive: true });
    if (!post) throw new NotFoundException('Publicación no encontrada');
    const recipient = await this.userModel.findOne({ _id: recipientId, isActive: true }).select('_id');
    if (!recipient) throw new NotFoundException('Usuario destinatario no encontrado');
    await this.sharedPostModel.create({
      postId: new Types.ObjectId(postId),
      senderId: new Types.ObjectId(senderId),
      recipientId: new Types.ObjectId(recipientId),
    });
    return { message: 'Publicación compartida correctamente' };
  }

  async findShared(userId: string) {
    const records = await this.sharedPostModel.find({
      recipientId: new Types.ObjectId(userId),
      senderId: { $ne: new Types.ObjectId(userId) },
    }).sort({ createdAt: -1 })
      .populate({ path: 'postId', match: { isActive: true }, populate: { path: 'userId', select: 'username profileImage firstName lastName' } })
      .populate({ path: 'senderId', select: 'username profileImage firstName lastName' })
      .exec();
    return records.filter(record => record.postId).map(record => ({
      sharedAt: record.createdAt,
      sharedBy: record.senderId,
      post: record.postId,
    }));
  }

  async like(postId: string, userId: string) {
    this.validatePostId(postId);
    const post = await this.postModel.findOne({ _id: postId, isActive: true });
    if (!post) throw new NotFoundException('Publicación no encontrada');
    if (post.likes.some(id => id.toString() === userId)) throw new ConflictException('Ya diste like a esta publicación');
    const updateResult = await this.postModel.updateOne(
      { _id: postId, isActive: true, likes: { $ne: new Types.ObjectId(userId) } },
      { $addToSet: { likes: new Types.ObjectId(userId) } },
    );
    if (updateResult.modifiedCount === 0) throw new ConflictException('Ya diste like a esta publicación');
    await this.activityModel.create({ type: 'like', userId: new Types.ObjectId(userId), postId: new Types.ObjectId(postId) });
    return { message: 'Like agregado correctamente' };
  }

  async unlike(postId: string, userId: string) {
    this.validatePostId(postId);
    const post = await this.postModel.findOneAndUpdate(
      { _id: postId, isActive: true, likes: new Types.ObjectId(userId) },
      { $pull: { likes: new Types.ObjectId(userId) } }, { returnDocument: 'after' },
    );
    if (post) return { message: 'Like eliminado correctamente' };
    const existingPost = await this.postModel.exists({ _id: postId, isActive: true });
    if (!existingPost) throw new NotFoundException('Publicación no encontrada');
    throw new BadRequestException('No diste like a esta publicación');
  }

  async remove(postId: string, userId: string, role: string) {
    this.validatePostId(postId);
    const post = await this.postModel.findOne({ _id: postId, isActive: true });
    if (!post) throw new NotFoundException('Publicación no encontrada');
    if (post.userId.toString() !== userId && role !== 'administrador') {
      throw new ForbiddenException('No tenés permisos para eliminar esta publicación');
    }
    post.isActive = false;
    await post.save();
    return { message: 'Publicación eliminada correctamente' };
  }
}