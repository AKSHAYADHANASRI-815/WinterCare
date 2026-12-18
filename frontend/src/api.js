const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';
export function getToken(){ return localStorage.getItem('wintercare_token'); }
export function saveSession(data){
  localStorage.setItem('wintercare_token', data.access_token);
  localStorage.setItem('wintercare_user', JSON.stringify(data.user));
}
export function clearSession(){
  localStorage.removeItem('wintercare_token');
  localStorage.removeItem('wintercare_user');
}
export function getUser(){
  try { return JSON.parse(localStorage.getItem('wintercare_user') || 'null'); } catch { return null; }
}
export async function api(path, options = {}){
  const headers = { ...(options.body instanceof FormData ? {} : {'Content-Type':'application/json'}), ...(options.headers || {}) };
  if(getToken()) headers.Authorization = `Bearer ${getToken()}`;
  const response = await fetch(`${API}${path}`, {...options, headers});
  const data = response.status === 204 ? null : await response.json().catch(()=>({detail:'Unexpected server response'}));
  if(!response.ok) throw new Error(data.detail || 'Something went wrong');
  return data;
}
