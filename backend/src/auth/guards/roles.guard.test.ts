import 'reflect-metadata';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ForbiddenException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { RolesGuard } from './roles.guard.js';
import { Roles } from '../decorators/roles.decorator.js';
import { UserRole } from '../../users/enums/user-role.enum.js';

class AdminOnlyController {
  @Roles(UserRole.ADMIN)
  handler() {}
}

class OwnerOrAdminController {
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  handler() {}
}

class OpenController {
  handler() {}
}

type TestController = {
  new (): { handler: () => void };
};

function makeContext(
  controller: TestController,
  user?: { role?: UserRole },
): ExecutionContext {
  return {
    getHandler: () => controller.prototype.handler,
    getClass: () => controller,
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
  } as unknown as ExecutionContext;
}

const guard = new RolesGuard(new Reflector());

test('allows any user when the route has no @Roles()', () => {
  const ctx = makeContext(OpenController, { role: UserRole.CUSTOMER });
  assert.equal(guard.canActivate(ctx), true);
});

test('allows an admin on an admin-only route', () => {
  const ctx = makeContext(AdminOnlyController, { role: UserRole.ADMIN });
  assert.equal(guard.canActivate(ctx), true);
});

test('blocks a customer on an admin-only route', () => {
  const ctx = makeContext(AdminOnlyController, { role: UserRole.CUSTOMER });
  assert.throws(() => guard.canActivate(ctx), ForbiddenException);
});

test('blocks an owner on an admin-only route', () => {
  const ctx = makeContext(AdminOnlyController, { role: UserRole.OWNER });
  assert.throws(() => guard.canActivate(ctx), ForbiddenException);
});

test('allows an owner on an owner-or-admin route', () => {
  const ctx = makeContext(OwnerOrAdminController, { role: UserRole.OWNER });
  assert.equal(guard.canActivate(ctx), true);
});

test('allows an admin on an owner-or-admin route', () => {
  const ctx = makeContext(OwnerOrAdminController, { role: UserRole.ADMIN });
  assert.equal(guard.canActivate(ctx), true);
});

test('blocks a customer on an owner-or-admin route', () => {
  const ctx = makeContext(OwnerOrAdminController, { role: UserRole.CUSTOMER });
  assert.throws(() => guard.canActivate(ctx), ForbiddenException);
});

test('blocks a user whose token has no role', () => {
  const ctx = makeContext(AdminOnlyController, {});
  assert.throws(() => guard.canActivate(ctx), ForbiddenException);
});

test('blocks a request with no user at all', () => {
  const ctx = makeContext(AdminOnlyController, undefined);
  assert.throws(() => guard.canActivate(ctx), ForbiddenException);
});
