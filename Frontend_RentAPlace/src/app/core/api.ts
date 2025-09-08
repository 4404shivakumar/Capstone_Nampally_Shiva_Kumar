
import { environment } from '../../environments/environment';
import axios, { AxiosRequestHeaders } from 'axios';

const tokenKey = 'rp_token';

function attachAuth(cfg: any) {
  const t = sessionStorage.getItem(tokenKey);
  if (!t) return cfg;

  // Axios v1: headers is AxiosHeaders -> use .set(...)
  if (cfg.headers && typeof cfg.headers.set === 'function') {
    cfg.headers.set('Authorization', `Bearer ${t}`);
  } else {
    // Axios v0.x: headers is a plain object
    (cfg.headers ??= {} as AxiosRequestHeaders);
    (cfg.headers as any).Authorization = `Bearer ${t}`;
  }
  return cfg;
}

export const api = axios.create({
  baseURL: environment.apiUrl,
});
api.interceptors.request.use(attachAuth);

export const msgApi = axios.create({
  baseURL: environment.messagingUrl,
});
msgApi.interceptors.request.use(attachAuth);
