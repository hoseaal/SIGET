import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { HttpError } from '../utils/http-error.js';

export const MAX_FILE_SIZE = 10 * 1024 * 1024;

const UPLOADS_ROOT = resolve(fileURLToPath(new URL('../../uploads', import.meta.url)));

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.doc', '.docx', '.xls', '.xlsx']);

function ensureDirectory(directory) {
  if (!existsSync(directory)) {
    mkdirSync(directory, { recursive: true });
  }
}

export function ensureUploadDirectories() {
  for (const folder of ['cedulas', 'plantillas', 'formatos']) {
    ensureDirectory(resolve(UPLOADS_ROOT, folder));
  }
}

function originalName(file) {
  return Buffer.from(file.originalname, 'latin1').toString('utf8');
}

function createUploader(folder) {
  const destination = resolve(UPLOADS_ROOT, folder);
  ensureDirectory(destination);

  return multer({
    storage: multer.diskStorage({
      destination,
      filename: (_request, file, callback) => {
        callback(null, `${Date.now()}-${randomUUID()}${extname(file.originalname).toLowerCase()}`);
      },
    }),
    limits: { fileSize: MAX_FILE_SIZE, files: 1 },
    fileFilter: (_request, file, callback) => {
      const extension = extname(file.originalname).toLowerCase();

      if (!ALLOWED_MIME_TYPES.has(file.mimetype) || !ALLOWED_EXTENSIONS.has(extension)) {
        callback(new HttpError(400, 'Solo se permiten archivos PDF, Word o Excel de hasta 10 MB.'));
        return;
      }

      callback(null, true);
    },
  }).single('file');
}

export const uploadCedulaFile = createUploader('cedulas');
export const uploadPlantillaFile = createUploader('plantillas');
export const uploadFormatoFile = createUploader('formatos');

export function toStoredFile(file) {
  return {
    fileName: file.filename,
    originalName: originalName(file),
    mimeType: file.mimetype,
    size: file.size,
  };
}

export function resolveStoredFile(folder, fileName) {
  if (!fileName || fileName.includes('..') || /[\\/]/.test(fileName)) {
    throw new HttpError(404, 'No se encontró el archivo solicitado.');
  }

  const filePath = resolve(UPLOADS_ROOT, folder, fileName);

  if (!filePath.startsWith(resolve(UPLOADS_ROOT, folder)) || !existsSync(filePath)) {
    throw new HttpError(404, 'No se encontró el archivo solicitado.');
  }

  return filePath;
}
