import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { FullPageLoader } from "./Loading";

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader message="Checking your session..." />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}
