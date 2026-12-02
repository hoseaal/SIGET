import api from '../utils/helpFetch.js'

export function login (ci, password) {
  return api.post('/auth/login', { ci, password })
}

export function currentUser () {
  return api.get('/auth/me')
}
