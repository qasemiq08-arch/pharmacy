import React, { useContext } from 'react';
import { Navigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

interface ProtectedRouteProps {
  element: React.ReactElement;
  requiredRole: string | string[];
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ element, requiredRole }) => {
  const auth = useContext(AuthContext);
  const user = auth?.user;

  if (!user) {
    return <Navigate to="/login" />;
  }

  const userRoles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];

  if (!userRoles.includes(user.role)) {
    return <Navigate to="/login" />;
  }

  return element;
};

export default ProtectedRoute;
