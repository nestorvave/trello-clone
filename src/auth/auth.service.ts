import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UserService } from '../user/user.service';
import { JwtService } from '@nestjs/jwt';
import { User } from 'src/user/entities/user.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { RefreshToken } from './entities/refrest-token.entities';
import { Repository } from 'typeorm';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UserService,
    private readonly jwtService: JwtService,
    @InjectRepository(RefreshToken)
    private readonly refreshRepo: Repository<RefreshToken>,
  ) {}

  async validateUser(email: string, pass: string) {
    const user = await this.usersService.findOneByEmail(email);

    if (!user) return null;

    if (user.password !== pass) return null;

    const { password, ...result } = user;
    return result;
  }

  generateToken(user: User) {
    return this.jwtService.sign({
      sub: user.id,
      email: user.email,
      role: user.role,
    });
  }

  generateAccessToken(user: User) {
    return this.jwtService.sign(
      {
        sub: user.id,
        email: user.email,
        role: user.role,
      },
      { expiresIn: '10m' },
    );
  }

  async login(user: User) {
    const accessToken = this.generateAccessToken(user);

    const refreshToken = crypto.randomUUID();

    const expires = new Date();
    expires.setDate(expires.getDate() + 7);

    await this.refreshRepo.save({
      tokenHash: refreshToken,
      expiresAt: expires,
      user,
    });

    return { accessToken, refreshToken };
  }

  async refresh(token: string) {
    const stored = await this.refreshRepo.findOne({
      where: { tokenHash: token, revoked: false },
      relations: ['user'],
    });

    if (!stored || stored.expiresAt < new Date())
      throw new UnauthorizedException();

    stored.revoked = true;
    await this.refreshRepo.save(stored);

    return this.login(stored.user);
  }
}
