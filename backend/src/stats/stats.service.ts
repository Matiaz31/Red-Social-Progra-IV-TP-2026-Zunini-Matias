import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '../users/schemas/user.schema';
import { Post, PostDocument } from '../posts/schemas/post.schema';
import { Comment, CommentDocument } from '../comments/schemas/comment.schema';
import { Activity, ActivityDocument } from '../activity/schemas/activity.schema';

@Injectable()
export class StatsService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Post.name) private readonly postModel: Model<PostDocument>,
    @InjectModel(Comment.name) private readonly commentModel: Model<CommentDocument>,
    @InjectModel(Activity.name) private readonly activityModel: Model<ActivityDocument>,
  ) {}

  async getDashboard(days: number) {
    if (![7, 30, 90].includes(days)) {
      throw new BadRequestException('El período debe ser de 7, 30 o 90 días');
    }

    const today = new Date();
    const endDate = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + 1));
    const startDate = new Date(endDate);
    startDate.setUTCDate(startDate.getUTCDate() - days);
    const dateFilter = { createdAt: { $gte: startDate, $lt: endDate } };

    const [
      totalUsers, activeUsers, totalPosts, activePosts, inactivePosts,
      totalComments, likesResult, postsByDate, usersByDate,
      loginsByUser, profileVisitsByUser, likesByDate,
    ] = await Promise.all([
      this.userModel.countDocuments().exec(),
      this.userModel.countDocuments({ isActive: true }).exec(),
      this.postModel.countDocuments().exec(),
      this.postModel.countDocuments({ isActive: true }).exec(),
      this.postModel.countDocuments({ isActive: false }).exec(),
      this.commentModel.countDocuments().exec(),
      this.postModel.aggregate([
        { $match: { isActive: true } },
        { $project: { likesCount: { $size: { $ifNull: ['$likes', []] } } } },
        { $group: { _id: null, total: { $sum: '$likesCount' } } },
      ]),
      this.postModel.aggregate([
        { $match: dateFilter },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'UTC' } }, total: { $sum: 1 } } },
      ]),
      this.userModel.aggregate([
        { $match: dateFilter },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'UTC' } }, total: { $sum: 1 } } },
      ]),
      this.activityModel.aggregate([
        { $match: { type: 'login', ...dateFilter } },
        { $group: { _id: '$userId', total: { $sum: 1 } } },
        { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
        { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
        { $project: { _id: 0, username: { $ifNull: ['$user.username', 'Usuario eliminado'] }, total: 1 } },
        { $sort: { total: -1, username: 1 } },
      ]),
      this.activityModel.aggregate([
        { $match: { type: 'profile_visit', ...dateFilter } },
        { $group: { _id: '$targetUserId', total: { $sum: 1 } } },
        { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
        { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
        { $project: { _id: 0, username: { $ifNull: ['$user.username', 'Usuario eliminado'] }, total: 1 } },
        { $sort: { total: -1, username: 1 } },
      ]),
      this.activityModel.aggregate([
        { $match: { type: 'like', ...dateFilter } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'UTC' } }, total: { $sum: 1 } } },
      ]),
    ]);

    const buildDailySeries = (results: { _id: string; total: number }[]) => {
      const values = new Map(results.map(item => [item._id, item.total]));
      const series: { date: string; total: number }[] = [];
      for (let i = 0; i < days; i++) {
        const date = new Date(startDate);
        date.setUTCDate(date.getUTCDate() + i);
        const key = date.toISOString().slice(0, 10);
        series.push({ date: key, total: values.get(key) ?? 0 });
      }
      return series;
    };

    return {
      period: days,
      summary: {
        totalUsers, activeUsers, totalPosts, activePosts, inactivePosts,
        totalComments, totalLikes: likesResult[0]?.total ?? 0,
      },
      postStatus: [
        { label: 'Activas', total: activePosts },
        { label: 'Dadas de baja', total: inactivePosts },
      ],
      postsByDate: buildDailySeries(postsByDate),
      usersByDate: buildDailySeries(usersByDate),
      loginsByUser,
      profileVisitsByUser,
      likesByDate: buildDailySeries(likesByDate),
    };
  }
}