import * as cedulaService from '../services/cedula.service.js';
import { HttpError, isRecord, parsePositiveInteger, sendControllerError } from '../utils/http-error.js';

function parseId(param, label) {
  const id = parsePositiveInteger(param);

  if (!id) {
    throw new HttpError(400, `El identificador de ${label} no es válido.`);
  }

  return id;
}

function assertBody(body) {
  if (!isRecord(body)) {
    throw new HttpError(400, 'El cuerpo de la solicitud debe ser un objeto JSON.');
  }
}

export async function listCedulas(request, response) {
  try {
    response.json(await cedulaService.listCedulas(request.query, request.authUser));
  } catch (error) {
    sendControllerError(error, response, 'listar cédulas');
  }
}

export async function createCedula(request, response) {
  try {
    assertBody(request.body);
    response.status(201).json(await cedulaService.createCedula(request.body, request.authUser, request.file));
  } catch (error) {
    sendControllerError(error, response, 'crear cédula');
  }
}

export async function updateCedula(request, response) {
  try {
    const id = parseId(request.params.id, 'la cédula');
    assertBody(request.body);
    response.json(await cedulaService.updateCedula(id, request.body, request.authUser, request.file));
  } catch (error) {
    sendControllerError(error, response, 'actualizar cédula');
  }
}

export async function deleteCedula(request, response) {
  try {
    const id = parseId(request.params.id, 'la cédula');
    response.json(await cedulaService.deleteCedula(id, request.authUser));
  } catch (error) {
    sendControllerError(error, response, 'eliminar cédula');
  }
}

export async function downloadCedula(request, response) {
  try {
    const id = parseId(request.params.id, 'la cédula');
    const file = await cedulaService.getCedulaFile(id, request.authUser);
    response.type(file.mimeType);
    response.download(file.path, file.fileName);
  } catch (error) {
    sendControllerError(error, response, 'descargar cédula');
  }
}
