import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Comment, CommentDocument } from './schemas/comment.schema';
import { Post, PostDocument } from '../posts/schemas/post.schema';

@Injectable()
export class CommentsService {
  constructor(
    @InjectModel(Comment.name)
    private readonly commentModel: Model<CommentDocument>,

    @InjectModel(Post.name)
    private readonly postModel: Model<PostDocument>,
  ) {}

  // Método existente: se conserva para no alterar su comportamiento.
  async findByPostIds(postIds: string[]) {
    const ids = postIds.map((id) => new Types.ObjectId(id));

    return this.commentModel
      .find({ postId: { $in: ids } })
      .populate('userId', 'username')
      .sort({ createdAt: 1 })
      .exec();
  }

  // Obtener comentarios de una publicación con paginación.
  async findByPost(postId: string, offset = 0, limit = 10) {
    if (!Types.ObjectId.isValid(postId)) {
      throw new BadRequestException(
        'El identificador de la publicación no es válido',
      );
    }

    if (!Number.isInteger(offset) || offset < 0) {
      throw new BadRequestException('El offset no es válido');
    }

    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new BadRequestException(
        'El limit debe estar entre 1 y 100',
      );
    }

    const postExists = await this.postModel.exists({
      _id: postId,
      isActive: true,
    });

    if (!postExists) {
      throw new NotFoundException('Publicación no encontrada');
    }

    const filter = { postId: new Types.ObjectId(postId) };

    const [comments, total] = await Promise.all([
      this.commentModel
        .find(filter)
        .populate('userId', 'username')
        .sort({ createdAt: -1 })
        .skip(offset)
        .limit(limit)
        .exec(),

      this.commentModel.countDocuments(filter).exec(),
    ]);

    return {
      comments,
      total,
      offset,
      limit,
    };
  }

  // Crear un comentario.
  async create(postId: string, userId: string, message: string) {
    if (!Types.ObjectId.isValid(postId)) {
      throw new BadRequestException(
        'El identificador de la publicación no es válido',
      );
    }

    const postExists = await this.postModel.exists({
      _id: postId,
      isActive: true,
    });

    if (!postExists) {
      throw new NotFoundException('Publicación no encontrada');
    }

    const comment = await this.commentModel.create({
      postId: new Types.ObjectId(postId),
      userId: new Types.ObjectId(userId),
      message,
    });

    return this.commentModel
      .findById(comment._id)
      .populate('userId', 'username')
      .exec();
  }

  // Editar un comentario propio.
  async update(commentId: string, userId: string, message: string) {
    if (!Types.ObjectId.isValid(commentId)) {
      throw new BadRequestException(
        'El identificador del comentario no es válido',
      );
    }

    const comment = await this.commentModel.findById(commentId).exec();

    if (!comment) {
      throw new NotFoundException('Comentario no encontrado');
    }

    if (comment.userId.toString() !== userId) {
      throw new ForbiddenException(
        'No tenés permiso para editar este comentario',
      );
    }

    return this.commentModel
      .findByIdAndUpdate(
        commentId,
        {
          message,
          modified: true,
        },
        {
          new: true,
          runValidators: true,
        },
      )
      .populate('userId', 'username')
      .exec();
  }
}