
import { Navigate } from "react-router-dom";
import { hasPermission, isAuthenticated } from "../services/auth";

interface ProtectedRouteProps {
    children: React.ReactNode;
    permission?: string;
}

export default function ProtectedRoute({
    children,
    permission
}: ProtectedRouteProps) {

    if (!isAuthenticated()) {
        return <Navigate to="/login" replace />;
    }

    if (permission && !hasPermission(permission)) {
        return <Navigate to="/unauthorized" replace />;
    }

    return <>{children}</>;
}
