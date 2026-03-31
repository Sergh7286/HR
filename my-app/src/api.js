import axios from 'axios';

const axiosClient = axios.create({
  baseURL: 'http://127.0.0.1:8001',
  headers: {
    'Content-Type': 'application/json',
  },
});


const publicRoutes = [
  '/auth/login/',
  '/auth/send-code/',
  '/auth/verify-code/',
  '/auth/forgot-password/request-code',
  '/auth/forgot-password/verify-code',
  '/auth/forgot-password/set-new-password',
];


axiosClient.interceptors.request.use(
  (config) => {
    const isPublic = publicRoutes.some(route => config.url.includes(route));

    if (!isPublic) {
      const token = localStorage.getItem('authToken');

      if (token) {

        config.headers.Authorization = token;
      }
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default axiosClient;
