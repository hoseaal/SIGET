import * as userService from '../services/user.service.js';
import { HttpError, isRecord, parsePositiveInteger, sendControllerError } from '../utils/http-error.js';

function parseId(param) {
  const id = parsePositiveInteger(param);

  if (!id) {
    throw new HttpError(400, 'El identificador del usuario no es válido.');
  }

  return id;
}

function assertBody(body) {
  if (!isRecord(body)) {
    throw new HttpError(400, 'El cuerpo de la solicitud debe ser un objeto JSON.');
  }
}

export async function listUsers(_request, response) {
  try {
    response.json(await userService.listUsers());
  } catch (error) {
    sendControllerError(error, response, 'listar usuarios');
  }
}

export async function listUserOptions(_request, response) {
  try {
    response.json(await userService.listUserOptions());
  } catch (error) {
    sendControllerError(error, response, 'listar opciones de usuarios');
  }
}

export async function createUser(request, response) {
  try {
    assertBody(request.body);
    response.status(201).json(await userService.createUser(request.body));
  } catch (error) {
    sendControllerError(error, response, 'crear usuario');
  }
}

export async function updateUser(request, response) {
  try {
    const id = parseId(request.params.id);
    assertBody(request.body);
    response.json(await userService.updateUser(id, request.body));
  } catch (error) {
    sendControllerError(error, response, 'actualizar usuario');
  }
}

export async function changeUserPassword(request, response) {
  try {
    const id = parseId(request.params.id);
    assertBody(request.body);
    response.json(await userService.changeUserPassword(id, request.body));
  } catch (error) {
    sendControllerError(error, response, 'cambiar contraseña');
  }
}

export async function deleteUser(request, response) {
  try {
    const id = parseId(request.params.id);
    response.json(await userService.deleteUser(id, request.authUser.id));
  } catch (error) {
    sendControllerError(error, response, 'eliminar usuario');
  }
}
