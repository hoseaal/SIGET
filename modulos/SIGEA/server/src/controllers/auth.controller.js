import { findCurrentUser, loginUser, registerUser } from '../services/auth.service.js';
import { changeOwnPassword, updateOwnProfile } from '../services/user.service.js';
import { HttpError, isRecord, sendControllerError } from '../utils/http-error.js';

export const register = async (request, response) => {
  try {
    if (!isRecord(request.body)) {
      throw new HttpError(400, 'El cuerpo de la solicitud debe ser un objeto JSON.');
    }

    const result = await registerUser(request.body);
    response.status(201).json(result);
  } catch (error) {
    sendControllerError(error, response, 'registrar usuario');
  }
};

export const login = async (request, response) => {
  try {
    if (!isRecord(request.body)) {
      throw new HttpError(400, 'El cuerpo de la solicitud debe ser un objeto JSON.');
    }

    const result = await loginUser(request.body);
    response.json(result);
  } catch (error) {
    sendControllerError(error, response, 'iniciar sesión');
  }
};

export const currentUser = async (request, response) => {
  try {
    if (!request.authUser) {
      throw new HttpError(401, 'Se requiere una sesión válida.');
    }

    response.json({ user: await findCurrentUser(request.authUser.id) });
  } catch (error) {
    sendControllerError(error, response, 'consultar usuario actual');
  }
};

export const updateProfile = async (request, response) => {
  try {
    if (!request.authUser) {
      throw new HttpError(401, 'Se requiere una sesión válida.');
    }

    if (!isRecord(request.body)) {
      throw new HttpError(400, 'El cuerpo de la solicitud debe ser un objeto JSON.');
    }

    response.json({ user: await updateOwnProfile(request.authUser.id, request.body) });
  } catch (error) {
    sendControllerError(error, response, 'actualizar perfil');
  }
};

export const changePassword = async (request, response) => {
  try {
    if (!request.authUser) {
      throw new HttpError(401, 'Se requiere una sesión válida.');
    }

    if (!isRecord(request.body)) {
      throw new HttpError(400, 'El cuerpo de la solicitud debe ser un objeto JSON.');
    }

    response.json(await changeOwnPassword(request.authUser.id, request.body));
  } catch (error) {
    sendControllerError(error, response, 'cambiar contraseña');
  }
};
