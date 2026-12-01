
export interface AuthUser {
    id: number;
    name: string;
    email: string;
    roles: string[];
    permissions: string[];
}

export function getUser(): AuthUser | null {
    const user = localStorage.getItem("user");

    return user ? JSON.parse(user) : null;
}

export function hasPermission(permission: string): boolean {
    const user = getUser();

    return user?.permissions.includes(permission) ?? false;
}

export function hasRole(role: string): boolean {
    const user = getUser();

    return user?.roles.includes(role) ?? false;
}

export function isAuthenticated(): boolean {
    return !!localStorage.getItem("token");
}

export function logoutUser() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
}
