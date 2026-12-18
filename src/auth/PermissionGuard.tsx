import React from 'react';
import type { Permission, Role } from '../types';
import { useAuth } from './AuthContext';

/**
 * Single source of truth for Role → Permission mapping.
 * Edit this map to retune permissions across the entire UI.
 */
const ROLE_PERMISSIONS: Record<Role, ReadonlySet<Permission>> = {
  SUPER_ADMIN: new Set<Permission>([
    'view',
    'filter',
    'export',
    'dispatch:write',
    'dispatch:delete',
    'config:edit',
    'users:manage',
  ]),
  ADMIN: new Set<Permission>([
    'view',
    'filter',
    'export',
    'dispatch:write',
  ]),
};

export function hasPermission(role: Role | undefined | null, permission: Permission): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role].has(permission);
}

export function usePermissions() {
  const { user } = useAuth();
  const role = user?.role ?? null;

  return {
    role,
    can: (permission: Permission) => hasPermission(role, permission),
    isSuperAdmin: role === 'SUPER_ADMIN',
    isAdmin: role === 'ADMIN',
  };
}

interface PermissionGuardProps {
  permission: Permission;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

/**
 * Centralized UI permission guard component.
 * Renders `children` only if the signed-in user holds `permission`.
 */
export function PermissionGuard({ permission, children, fallback = null }: PermissionGuardProps) {
  const { can } = usePermissions();
  return can(permission) ? <>{children}</> : <>{fallback}</>;
}
