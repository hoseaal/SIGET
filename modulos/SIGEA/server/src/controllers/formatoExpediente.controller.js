import * as formatoService from '../services/formatoExpediente.service.js';
import { HttpError, isRecord, parsePositiveInteger, sendControllerError } from '../utils/http-error.js';

function parseId(param) {
  const id = parsePositiveInteger(param);

  if (!id) {
    throw new HttpError(400, 'El identificador del formato no es válido.');
  }

  return id;
}

function assertBody(body) {
  if (!isRecord(body)) {
    throw new HttpError(400, 'El cuerpo de la solicitud debe ser un objeto JSON.');
  }
}

export async function listFormatos(request, response) {
  try {
    response.json(await formatoService.listFormatos(request.query, request.authUser));
  } catch (error) {
    sendControllerError(error, response, 'listar formatos');
  }
}

export async function createFormato(request, response) {
  try {
    assertBody(request.body);
    response.status(201).json(await formatoService.createFormato(request.body, request.authUser, request.file));
  } catch (error) {
    sendControllerError(error, response, 'crear formato');
  }
}

export async function deleteFormato(request, response) {
  try {
    const id = parseId(request.params.id);
    response.json(await formatoService.deleteFormato(id, request.authUser));
  } catch (error) {
    sendControllerError(error, response, 'eliminar formato');
  }
}

export async function downloadFormato(request, response) {
  try {
    const id = parseId(request.params.id);
    const file = await formatoService.getFormatoFile(id, request.authUser);
    response.type(file.mimeType);
    response.download(file.path, file.fileName);
  } catch (error) {
    sendControllerError(error, response, 'descargar formato');
  }
}
