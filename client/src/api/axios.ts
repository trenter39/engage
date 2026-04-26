import axios from 'axios';

// Axios instance with credentials
const api = axios.create({
    baseURL: 'http://localhost:8080/api',
    withCredentials: true,
});

export default api;