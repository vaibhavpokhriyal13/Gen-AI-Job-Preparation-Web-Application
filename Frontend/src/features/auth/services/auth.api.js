import api from "../../../ui/api"

const data = (response) => response.data

export const register = ({ username, email, password }) => api.post("/api/auth/register", { username, email, password }).then(data)
export const login = ({ email, password }) => api.post("/api/auth/login", { email, password }).then(data)
export const logout = () => api.get("/api/auth/logout").then(data)
// Errors reach the auth context, so it can tell an expired session (401) from a network problem
export const getMe = () => api.get("/api/auth/get-me").then(data)
export const forgotPassword = (email) => api.post("/api/auth/forgot-password", { email }).then(data)
export const resetPassword = (token, password) => api.post("/api/auth/reset-password", { token, password }).then(data)
