
import api from "./api";

// Fetch users with pagination, search and role filter.
export const getUsers = async (params: {
    page?: number;
    per_page?: number;
    search?: string;
    role?: string;
}) => {
    const response = await api.get("/admin/users", { params });
    return response.data.data;
};

// Update a user's role.
export const updateUserRole = async (userId: number, role: string) => {
    const response = await api.put(`/admin/users/${userId}/role`, {
        role,
    });

    return response.data;
};
