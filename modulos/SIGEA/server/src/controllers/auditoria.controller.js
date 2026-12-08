import * as auditoriaService from '../services/auditoria.service.js';
import { HttpError, isRecord, parsePositiveInteger, sendControllerError } from '../utils/http-error.js';

function parseId(param) {
  const id = parsePositiveInteger(param);

  if (!id) {
    throw new HttpError(400, 'El identificador de la auditoría no es válido.');
  }

  return id;
}

function parseTeamId(param) {
  const id = parsePositiveInteger(param);

  if (!id) {
    throw new HttpError(400, 'El identificador del miembro del equipo no es válido.');
  }

  return id;
}

function assertBody(body) {
  if (!isRecord(body)) {
    throw new HttpError(400, 'El cuerpo de la solicitud debe ser un objeto JSON.');
  }
}

export async function createAuditoria(request, response) {
  try {
    assertBody(request.body);
    response.status(201).json(await auditoriaService.createAuditoria(request.body, request.authUser));
  } catch (error) {
    sendControllerError(error, response, 'crear auditoría');
  }
}

export async function listAuditorias(request, response) {
  try {
    response.json(await auditoriaService.listAuditorias(request.query, request.authUser));
  } catch (error) {
    sendControllerError(error, response, 'listar auditorías');
  }
}

export async function listMyAuditorias(request, response) {
  try {
    response.json(await auditoriaService.listMyAuditorias(request.query, request.authUser));
  } catch (error) {
    sendControllerError(error, response, 'listar mis auditorías');
  }
}

export async function getAuditoria(request, response) {
  try {
    const id = parseId(request.params.id);
    response.json(await auditoriaService.getAuditoria(id, request.authUser));
  } catch (error) {
    sendControllerError(error, response, 'obtener auditoría');
  }
}

export async function updateAuditoria(request, response) {
  try {
    const id = parseId(request.params.id);
    assertBody(request.body);
    response.json(await auditoriaService.updateAuditoria(id, request.body, request.authUser));
  } catch (error) {
    sendControllerError(error, response, 'actualizar auditoría');
  }
}

export async function deleteAuditoria(request, response) {
  try {
    const id = parseId(request.params.id);
    assertBody(request.body);
    response.json(await auditoriaService.deleteAuditoria(id, request.body, request.authUser));
  } catch (error) {
    sendControllerError(error, response, 'eliminar auditoría');
  }
}

export async function listTeam(request, response) {
  try {
    const id = parseId(request.params.id);
    response.json(await auditoriaService.listTeam(id, request.authUser));
  } catch (error) {
    sendControllerError(error, response, 'listar equipo de auditoría');
  }
}

export async function addTeamMember(request, response) {
  try {
    const id = parseId(request.params.id);
    assertBody(request.body);
    response.status(201).json(await auditoriaService.addTeamMember(id, request.body, request.authUser));
  } catch (error) {
    sendControllerError(error, response, 'agregar miembro del equipo');
  }
}

export async function removeTeamMember(request, response) {
  try {
    const id = parseId(request.params.id);
    const teamId = parseTeamId(request.params.teamId);
    response.json(await auditoriaService.removeTeamMember(id, teamId, request.authUser));
  } catch (error) {
    sendControllerError(error, response, 'eliminar miembro del equipo');
  }
}