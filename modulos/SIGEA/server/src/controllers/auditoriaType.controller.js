import * as auditoriaTypeService from '../services/auditoriaType.service.js';
import { HttpError, isRecord, sendControllerError } from '../utils/http-error.js';

export async function listAuditoriaTypes(_request, response) {
  try {
    response.json(await auditoriaTypeService.listAuditoriaTypes());
  } catch (error) {
    sendControllerError(error, response, 'listar tipos de auditoría');
  }
}

export async function createAuditoriaType(request, response) {
  try {
    if (!isRecord(request.body)) {
      throw new HttpError(400, 'El cuerpo de la solicitud debe ser un objeto JSON.');
    }

    response.status(201).json(await auditoriaTypeService.createAuditoriaType(request.body));
  } catch (error) {
    sendControllerError(error, response, 'crear tipo de auditoría');
  }
}
