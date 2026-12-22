import { createContext, useContext, useState } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(
    () => localStorage.getItem("stockwise_token")
  );

  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("stockwise_user");

    return savedUser ? JSON.parse(savedUser) : null;
  });

  const login = async (email, password) => {
    const response = await api.post("/auth/login", {
      email,
      password,
    });

    const data = response.data;

    const receivedToken =
      data.token ||
      data.accessToken ||
      data.data?.token;

    if (!receivedToken) {
      throw new Error("The server did not return an authentication token.");
    }

    const receivedUser = data.user || data.data?.user || {
      email,
      role: "admin",
    };

    localStorage.setItem("stockwise_token", receivedToken);
    localStorage.setItem("stockwise_user", JSON.stringify(receivedUser));

    setToken(receivedToken);
    setUser(receivedUser);

    return receivedUser;
  };

  const updateUser = (updatedUser) => {
    const mergedUser = {
      ...user,
      ...updatedUser,
    };

    localStorage.setItem("stockwise_user", JSON.stringify(mergedUser));
    setUser(mergedUser);
  };

  const logout = () => {
    localStorage.removeItem("stockwise_token");
    localStorage.removeItem("stockwise_user");

    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAuthenticated: Boolean(token),
        login,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}