import {
  Injectable, NotFoundException, BadRequestException, ConflictException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { CreateAdminUserDto } from './dto/create-admin-user.dto';
import { Model, Types } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { User, UserDocument } from './schemas/user.schema';
import { UpdateAdminUserDto } from './dto/update-admin-user.dto';
import { Activity, ActivityDocument } from '../activity/schemas/activity.schema';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Activity.name) private readonly activityModel: Model<ActivityDocument>,
  ) {}

  async findByEmail(email: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ email }).exec();
  }

  async findAll() {
    return this.userModel.find().select('-password').sort({ createdAt: -1 }).exec();
  }

  async findShareOptions(currentUserId: string) {
    return this.userModel.find({ _id: { $ne: new Types.ObjectId(currentUserId) }, isActive: true })
      .select('_id firstName lastName username profileImage')
      .sort({ username: 1 }).lean().exec();
  }

  async updateById(id: string, userData: Partial<User>): Promise<UserDocument> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('El identificador del usuario no es válido');
    }
    const user = await this.userModel.findByIdAndUpdate(id, userData, {
      new: true, runValidators: true,
    }).select('-password').exec();
    if (!user) throw new NotFoundException('Usuario no encontrado');
    return user;
  }

  async setActive(id: string, isActive: boolean): Promise<UserDocument> {
    return this.updateById(id, { isActive });
  }

  async findById(id: string): Promise<UserDocument | null> {
    return this.userModel.findById(id).exec();
  }

  async findPublicProfile(id: string, viewerId: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('El identificador del usuario no es válido');
    }
    const user = await this.userModel.findOne({ _id: id, isActive: true })
      .select('_id firstName lastName username description profileImage createdAt')
      .lean().exec();
    if (!user) throw new NotFoundException('Usuario no encontrado');

    // No contar las visitas del propio usuario.
    if (viewerId !== id) {
      await this.activityModel.create({
        type: 'profile_visit',
        userId: new Types.ObjectId(viewerId),
        targetUserId: new Types.ObjectId(id),
      });
    }
    return user;
  }

  async findByEmailWithPassword(email: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ email }).select('+password').exec();
  }

  async findByUsername(username: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ username }).exec();
  }

  async create(userData: Partial<User>): Promise<UserDocument> {
    return new this.userModel(userData).save();
  }

  async findByIdentifierWithPassword(identifier: string): Promise<UserDocument | null> {
    const normalizedIdentifier = identifier.trim().toLowerCase();
    return this.userModel.findOne({
      $or: [{ email: normalizedIdentifier }, { username: normalizedIdentifier }],
    }).select('+password').exec();
  }

  async updateAdminUser(id: string, userData: UpdateAdminUserDto) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('El identificador del usuario no es válido');
    }
    const currentUser = await this.findById(id);
    if (!currentUser) throw new NotFoundException('Usuario no encontrado');

    const updateData: Partial<User> = {};
    if (userData.firstName !== undefined) updateData.firstName = userData.firstName;
    if (userData.lastName !== undefined) updateData.lastName = userData.lastName;

    if (userData.email !== undefined) {
      const email = userData.email.trim().toLowerCase();
      const existingEmail = await this.findByEmail(email);
      if (existingEmail && existingEmail._id.toString() !== id) {
        throw new ConflictException('El correo electrónico ya está registrado');
      }
      updateData.email = email;
    }

    if (userData.username !== undefined) {
      const username = userData.username.trim().toLowerCase();
      const existingUsername = await this.findByUsername(username);
      if (existingUsername && existingUsername._id.toString() !== id) {
        throw new ConflictException('El nombre de usuario ya está registrado');
      }
      updateData.username = username;
    }

    if (userData.birthDate !== undefined) updateData.birthDate = new Date(userData.birthDate);
    if (userData.description !== undefined) updateData.description = userData.description;
    if (userData.role !== undefined) updateData.role = userData.role;
    if (userData.password) updateData.password = await bcrypt.hash(userData.password, 10);
    return this.updateById(id, updateData);
  }

  async createAdminUser(userData: CreateAdminUserDto) {
    const email = userData.email.trim().toLowerCase();
    const username = userData.username.trim().toLowerCase();
    if (await this.findByEmail(email)) {
      throw new ConflictException('El correo electrónico ya está registrado');
    }
    if (await this.findByUsername(username)) {
      throw new ConflictException('El nombre de usuario ya está registrado');
    }
    const hashedPassword = await bcrypt.hash(userData.password, 10);
    const newUser = await this.create({
      ...userData, email, username, birthDate: new Date(userData.birthDate),
      password: hashedPassword, role: userData.role ?? 'usuario',
    });
    return { ...newUser.toObject(), password: undefined };
  }
}