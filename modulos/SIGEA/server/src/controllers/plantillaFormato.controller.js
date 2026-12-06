import * as plantillaService from '../services/plantillaFormato.service.js';
import { HttpError, isRecord, parsePositiveInteger, sendControllerError } from '../utils/http-error.js';

function parseId(param) {
  const id = parsePositiveInteger(param);

  if (!id) {
    throw new HttpError(400, 'El identificador de la plantilla no es válido.');
  }

  return id;
}

function assertBody(body) {
  if (!isRecord(body)) {
    throw new HttpError(400, 'El cuerpo de la solicitud debe ser un objeto JSON.');
  }
}

export async function listPlantillas(request, response) {
  try {
    response.json(await plantillaService.listPlantillas(request.query));
  } catch (error) {
    sendControllerError(error, response, 'listar plantillas');
  }
}

export async function createPlantilla(request, response) {
  try {
    assertBody(request.body);
    response.status(201).json(await plantillaService.createPlantilla(request.body, request.authUser, request.file));
  } catch (error) {
    sendControllerError(error, response, 'crear plantilla');
  }
}

export async function deletePlantilla(request, response) {
  try {
    const id = parseId(request.params.id);
    response.json(await plantillaService.deletePlantilla(id));
  } catch (error) {
    sendControllerError(error, response, 'eliminar plantilla');
  }
}

export async function downloadPlantilla(request, response) {
  try {
    const id = parseId(request.params.id);
    const file = await plantillaService.getPlantillaFile(id);
    response.type(file.mimeType);
    response.download(file.path, file.fileName);
  } catch (error) {
    sendControllerError(error, response, 'descargar plantilla');
  }
}
