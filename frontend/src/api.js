import axios from 'axios';

const api = axios.create({
  baseURL: 'http://127.0.0.1:8000/api',
});

export const getSystemState = () => api.get('/state');
export const updateSystemState = (data) => api.post('/state/update', data);
export const resetSystemState = () => api.post('/state/reset');
export const getDashboardKpis = () => api.get('/dashboard/kpis');
export const getHospitalPredictions = () => api.get('/hospitals/overload-prediction');
export const getAmbulanceRoute = (data) => api.post('/ambulance/route', data);
export const triagePatient = (data) => api.post('/triage', data);
export const getOutbreakWarnings = () => api.get('/outbreak/warnings');
export const getResourceBalancer = () => api.get('/resources/balancer');
export const getAgencyStatusFeed = () => api.get('/agency/status-feed');

export default api;
