// common/user-throttler.guard.ts
import { Injectable } from '@nestjs/common';
import { ThrottlerGuard, ThrottlerStorageService } from '@nestjs/throttler';
import { Reflector } from '@nestjs/core';

@Injectable()
export class UserThrottlerGuard extends ThrottlerGuard {
  constructor(
    options: any,
    storageService: ThrottlerStorageService,
    reflector: Reflector,
  ) {
    super(options, storageService, reflector);
  }

  protected async getTracker(req: Record<string, any>): Promise<string> {
    if (req.route?.path === '/auth/login' || req.url?.includes('/auth/login')) {
      const key = `ip-${req.ip}`;
      return key;
    }

    const key = req?.user?.id ? `user-${req.user.id}` : `ip-${req.ip}`;

    return key;
  }
}
