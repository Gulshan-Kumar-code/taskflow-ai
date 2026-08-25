import axios, { AxiosInstance } from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

class ApiClient {
  private instance: AxiosInstance;
  private accessToken: string | null = null;

  constructor() {
    this.instance = axios.create({
      baseURL: `${API_URL}/api/v1`,
      withCredentials: false,
      headers: { 'Content-Type': 'application/json' },
    });

    // Request interceptor: attach access token
    this.instance.interceptors.request.use((config) => {
      if (this.accessToken) {
        config.headers.Authorization = `Bearer ${this.accessToken}`;
      }
      return config;
    });

    // Response interceptor: auto-refresh on 401
    this.instance.interceptors.response.use(
      (res) => res,
      async (err) => {
        const original = err.config;
        if (err.response?.status === 401 && !original._retry) {
          original._retry = true;
          const refreshed = await this.tryRefresh();
          if (refreshed) {
            original.headers.Authorization = `Bearer ${this.accessToken}`;
            return this.instance(original);
          }
        }
        return Promise.reject(err);
      },
    );
  }

  setAccessToken(token: string | null) {
    this.accessToken = token;
  }

  getAccessToken() {
    return this.accessToken;
  }

  private async tryRefresh(): Promise<boolean> {
    const refreshToken = typeof window !== 'undefined' ? localStorage.getItem('refreshToken') : null;
    if (!refreshToken) return false;
    try {
      const { data } = await this.instance.post('/auth/refresh', { refreshToken });
      this.setAccessToken(data.accessToken);
      if (typeof window !== 'undefined') {
        localStorage.setItem('accessToken', data.accessToken);
        localStorage.setItem('refreshToken', data.refreshToken);
        localStorage.setItem('user', JSON.stringify(data.user));
      }
      return true;
    } catch {
      this.logout();
      return false;
    }
  }

  logout() {
    this.setAccessToken(null);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
    }
  }

  get<T = any>(url: string, params?: any) {
    return this.instance.get<T>(url, { params }).then((r) => r.data);
  }

  post<T = any>(url: string, body?: any) {
    return this.instance.post<T>(url, body).then((r) => r.data);
  }

  patch<T = any>(url: string, body?: any) {
    return this.instance.patch<T>(url, body).then((r) => r.data);
  }

  delete<T = any>(url: string) {
    return this.instance.delete<T>(url).then((r) => r.data);
  }
}

export const api = new ApiClient();

// Auto-hydrate from localStorage on first import
if (typeof window !== 'undefined') {
  const token = localStorage.getItem('accessToken');
  if (token) api.setAccessToken(token);
}
