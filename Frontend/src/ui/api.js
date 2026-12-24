import axios from "axios"

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL, withCredentials: true })

// Safari on iPhone blocks cookies from another address, so the token is also sent as a header
api.interceptors.request.use((config) => {
    const token = localStorage.getItem("auth_token")
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
})

// When a session ends in the middle of something, tell the app so it can show the sign-in page
api.interceptors.response.use(undefined, (error) => {
    if (error.response?.status === 401) window.dispatchEvent(new Event("signed-out"))
    return Promise.reject(error)
})

export default api
