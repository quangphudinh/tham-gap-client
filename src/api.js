const API_URL = import.meta.env.VITE_API_URL;

async function postApi(body) {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(body),
  });
  return res.json();
}

export const api = {
  submit: (payload) => postApi({ action: 'submit', payload }),
  login: (username, password) => postApi({ action: 'login', username, password }),
  list: (token) => postApi({ action: 'list', token }),
  updateStatus: (token, rowIndex, status) => postApi({ action: 'updateStatus', token, rowIndex, status }),
};