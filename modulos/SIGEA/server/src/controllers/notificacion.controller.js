import * as notificacionService from '../services/notificacion.service.js';
import { HttpError, parsePositiveInteger, sendControllerError } from '../utils/http-error.js';

function parseId(param, label) {
  const id = parsePositiveInteger(param);

  if (!id) {
    throw new HttpError(400, `El identificador de ${label} no es válido.`);
  }

  return id;
}

export async function listNotifications(request, response) {
  try {
    response.json(await notificacionService.listNotifications(request.authUser.id));
  } catch (error) {
    sendControllerError(error, response, 'listar notificaciones');
  }
}

export async function markNotificationRead(request, response) {
  try {
    const id = parseId(request.params.id, 'la notificación');
    response.json(await notificacionService.markNotificationRead(request.authUser.id, id));
  } catch (error) {
    sendControllerError(error, response, 'marcar notificación como leída');
  }
}

export async function markAuditNotificationsRead(request, response) {
  try {
    const auditId = parseId(request.params.auditId, 'la auditoría');
    response.json(await notificacionService.markAuditNotificationsRead(request.authUser.id, auditId));
  } catch (error) {
    sendControllerError(error, response, 'marcar notificaciones del expediente');
  }
}

export async function markAllNotificationsRead(request, response) {
  try {
    response.json(await notificacionService.markAllNotificationsRead(request.authUser.id));
  } catch (error) {
    sendControllerError(error, response, 'marcar notificaciones como leídas');
  }
}
