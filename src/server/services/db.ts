import { User, Role, Permission, Module, Task, Tag } from '../types';

// Simulates a database using in-memory arrays.
interface InMemoryDatabase {
    users: User[];
    roles: Role[];
    permissions: Permission[];
    modules: Module[];
    tasks: Task[];
    tags: Tag[];
    nextUserId: number;
    nextRoleId: number;
    nextPermissionId: number;
    nextModuleId: number;
    nextTaskId: number;
    nextTagId: number;
}

const DATABASE_KEY = 'gameforge-db-simulation';

const getDefaultDatabase = (): InMemoryDatabase => ({
    users: [
        { id: 1, email: 'admin@gameforge.com', passwordHash: 'hashed_admin_password', roles: ['ADMIN', 'admin'] },
        { id: 2, email: 'user@gameforge.com', passwordHash: 'hashed_user_password', roles: ['USER'] },
        { id: 3, email: 'superadmin@gameforge.com', passwordHash: 'hashed_superadmin_password', roles: ['ADMIN', 'superadmin'] },
        { id: 4, email: 'template-admin@gameforge.com', passwordHash: 'hashed_template_admin_password', roles: ['template-admin'] }
    ],
    roles: [
        { id: 1, name: 'ADMIN', permissions: ['manage_users', 'manage_roles'] },
        { id: 2, name: 'USER', permissions: ['view_content'] },
        { id: 3, name: 'superadmin', permissions: ['manage_modules'] },
        { id: 4, name: 'template-admin', permissions: ['manage_templates', 'manage_widgets'] }
    ],
    permissions: [
        { id: 1, action: 'manage_users', subject: 'Allows managing users.' },
        { id: 2, action: 'manage_roles', subject: 'Allows managing roles.' },
        { id: 3, action: 'view_content', subject: 'Allows viewing content.' },
        { id: 4, action: 'manage_modules', subject: 'Allows managing system modules.'}
    ],
    modules: [],
    tasks: [],
    tags: [],
    nextUserId: 5,
    nextRoleId: 5,
    nextPermissionId: 5,
    nextModuleId: 1,
    nextTaskId: 1,
    nextTagId: 1,
});

const loadDatabase = (): InMemoryDatabase => {
    // This service now works purely in-memory and does not interact with localStorage
    // to prevent conflicts with the new DataService.
    return getDefaultDatabase();
};

export const saveDatabase = (): void => {
    // This is now a no-op. The DataService is the single source of truth for localStorage persistence.
    // This prevents the auth service from overwriting project data.
};

export const database: InMemoryDatabase = loadDatabase();