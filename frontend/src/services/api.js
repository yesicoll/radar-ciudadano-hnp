import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1';

export const TOKEN_KEY = 'hnp_admin_token';
export const USER_KEY = 'hnp_admin_user';

export const api = axios.create({
    baseURL: API_URL,
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export const authApi = {
    login: (credentials) => api.post('/auth/login', credentials).then((r) => r.data),
    me: () => api.get('/auth/me').then((r) => r.data),
};

export const casosApi = {
    list: (params) => api.get('/casos', { params }).then((r) => r.data),
    create: (payload) => api.post('/casos', payload).then((r) => r.data),
    update: (id, payload) => api.put(`/casos/${id}`, payload).then((r) => r.data),
    uploadEvidencia: (id, formData) =>
        api
            .post(`/casos/${id}/evidencias`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            })
            .then((r) => r.data),
    deleteEvidencia: (id, evidenciaId) =>
        api.delete(`/casos/${id}/evidencias/${evidenciaId}`).then((r) => r.data),
};

export const catalogosApi = {
    getAll: (incluirInactivos = true) =>
        api.get('/catalogos', { params: { incluir_inactivos: incluirInactivos } }).then((r) => r.data),
    createCategoria: (payload) => api.post('/catalogos/categorias', payload).then((r) => r.data),
    updateCategoria: (id, payload) => api.put(`/catalogos/categorias/${id}`, payload).then((r) => r.data),
    createCentro: (payload) => api.post('/catalogos/centros-integradores', payload).then((r) => r.data),
    updateCentro: (id, payload) => api.put(`/catalogos/centros-integradores/${id}`, payload).then((r) => r.data),
    createLocalidad: (payload) => api.post('/catalogos/localidades', payload).then((r) => r.data),
    updateLocalidad: (id, payload) => api.put(`/catalogos/localidades/${id}`, payload).then((r) => r.data),
};

export const bibliotecaApi = {
    list: () => api.get('/biblioteca').then((r) => r.data),
    upload: (formData) =>
        api
            .post('/biblioteca', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            })
            .then((r) => r.data),
    remove: (id) => api.delete(`/biblioteca/${id}`).then((r) => r.data),
};
