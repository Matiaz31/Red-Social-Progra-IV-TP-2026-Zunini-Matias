import {
  Injectable,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import { CloudinaryService, UploadedFile } from '../cloudinary/cloudinary.service';
import { RegisterDto } from './dto/register.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  async login(identifier: string, password: string) {
    const user = await this.usersService.findByIdentifierWithPassword(
      identifier,
    );

    if (!user) {
      throw new UnauthorizedException('Credenciales incorrectas');
    }
    if (!user.isActive) {
      throw new UnauthorizedException(
        'La cuenta está desactivada',
      );
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      user.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Credenciales incorrectas');
    }

    const payload = {
      sub: user._id.toString(),
      email: user.email,
      username: user.username,
      role: user.role,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      message: 'Inicio de sesión exitoso',
      accessToken,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        username: user.username,
        birthDate: user.birthDate,
        description: user.description,
        profileImage: user.profileImage,
        role: user.role,
      },
    };
  }

  async authorize(token: string) {
    try {
      const payload = await this.jwtService.verifyAsync(token);

      const user = await this.usersService.findById(payload.sub);

      if (!user || !user.isActive) {
        throw new UnauthorizedException(
          'Usuario inexistente o cuenta desactivada',
        );
      }

      return {
        valid: true,
        user: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          username: user.username,
          role: user.role,
        },
      };
    } catch {
      throw new UnauthorizedException('Token inválido o expirado');
    }
  }

  async refresh(token: string) {
    try {
      const payload = await this.jwtService.verifyAsync(token);

      const newPayload = {
        sub: payload.sub,
        email: payload.email,
        username: payload.username,
        role: payload.role,
      };

      const accessToken = await this.jwtService.signAsync(newPayload);

      return {
        message: 'Token renovado correctamente',
        accessToken,
      };
    } catch {
      throw new UnauthorizedException('Token inválido o expirado');
    }
  }

  async register(userData: RegisterDto, file?: UploadedFile) {
    const existingEmail = await this.usersService.findByEmail(
      userData.email,
    );

    if (existingEmail) {
      throw new ConflictException('El correo electrónico ya está registrado');
    }

    const existingUsername = await this.usersService.findByUsername(
      userData.username,
    );

    if (existingUsername) {
      throw new ConflictException('El nombre de usuario ya está registrado');
    }

    let profileImage = '';

    if (file) {
      const uploadResult = await this.cloudinaryService.uploadImage(
        file,
        'red-social/profile-images',
      );

      profileImage = uploadResult.secure_url;
    }

    const hashedPassword = await bcrypt.hash(userData.password, 10);

    const user = await this.usersService.create({
      ...userData,
      birthDate: new Date(userData.birthDate),
      password: hashedPassword,
      profileImage,
      role: 'usuario',
    });

    
    const payload = {
      sub: user._id.toString(),
      email: user.email,
      username: user.username,
      role: user.role,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      message: 'Usuario registrado correctamente',
      accessToken,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        username: user.username,
        birthDate: user.birthDate,
        description: user.description,
        profileImage: user.profileImage,
        role: user.role,
      },
    };
  }
}