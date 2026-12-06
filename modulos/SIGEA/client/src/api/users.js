import api from '../utils/helpFetch.js'

export function listUsers () {
  return api.get('/users')
}

export function listUserOptions () {
  return api.get('/users/options')
}

export function createUser (data) {
  return api.post('/users', data)
}

export function updateUser (id, data) {
  return api.put(`/users/${id}`, data)
}

export function changePassword (id, password) {
  return api.put(`/users/${id}/password`, { password })
}

export function deleteUser (id) {
  return api.delete(`/users/${id}`)
}
