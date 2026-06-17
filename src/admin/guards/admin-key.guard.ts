import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

@Injectable()
export class AdminKeyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const key = process.env.ADMIN_API_KEY;
    if (!key) {
      throw new UnauthorizedException('ADMIN_API_KEY non configurée sur le serveur.');
    }
    const req = context.switchToHttp().getRequest<{ headers: Record<string, string> }>();
    const provided = req.headers['x-admin-key'];
    if (!provided || provided !== key) {
      throw new UnauthorizedException('Clé admin invalide.');
    }
    return true;
  }
}
