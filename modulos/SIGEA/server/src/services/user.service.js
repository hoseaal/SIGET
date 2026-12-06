import bcrypt from 'bcryptjs';
import { prisma } from '../config/prisma.js';
import {
  changeOwnPasswordSchema,
  changePasswordSchema,
  createUserSchema,
  updateOwnProfileSchema,
  updateUserSchema,
} from '../schemas/user.schema.js';
import { HttpError, parseOrThrow } from '../utils/http-error.js';

const bcryptRounds = 12;

const userSelect = {
  id: true,
  name: true,
  ci: true,
  rol: true,
  createdAt: true,
};

function mapUserError(error) {
  if (error.code === 'P2002') {
    return new HttpError(409, 'Ya existe un usuario con esa cédula.');
  }

  if (error.code === 'P2025') {
    return new HttpError(404, 'No se encontró el usuario solicitado.');
  }

  return error;
}

export async function listUsers() {
  return prisma.usuario.findMany({
    select: {
      ...userSelect,
      _count: { select: { auditoriasAsignadas: true } },
    },
    orderBy: { name: 'asc' },
  });
}

export async function listUserOptions() {
  return prisma.usuario.findMany({
    select: { id: true, name: true, ci: true, rol: true },
    orderBy: { name: 'asc' },
  });
}

export async function createUser(input) {
  const data = parseOrThrow(createUserSchema, input);

  try {
    return await prisma.usuario.create({
      data: {
        name: data.name,
        ci: data.ci,
        rol: data.rol,
        password: await bcrypt.hash(data.password, bcryptRounds),
      },
      select: userSelect,
    });
  } catch (error) {
    throw mapUserError(error);
  }
}

export async function updateUser(id, input) {
  const data = parseOrThrow(updateUserSchema, input);

  if (Object.keys(data).length === 0) {
    throw new HttpError(400, 'Debe indicar al menos un campo para actualizar.');
  }

  try {
    return await prisma.usuario.update({
      where: { id },
      data,
      select: userSelect,
    });
  } catch (error) {
    throw mapUserError(error);
  }
}

export async function updateOwnProfile(id, input) {
  const data = parseOrThrow(updateOwnProfileSchema, input);

  try {
    return await prisma.usuario.update({
      where: { id },
      data,
      select: userSelect,
    });
  } catch (error) {
    throw mapUserError(error);
  }
}

export async function changeUserPassword(id, input) {
  const { password } = parseOrThrow(changePasswordSchema, input);

  try {
    await prisma.usuario.update({
      where: { id },
      data: { password: await bcrypt.hash(password, bcryptRounds) },
    });

    return { message: 'Contraseña actualizada correctamente.' };
  } catch (error) {
    throw mapUserError(error);
  }
}

export async function changeOwnPassword(id, input) {
  const { currentPassword, password } = parseOrThrow(changeOwnPasswordSchema, input);

  const user = await prisma.usuario.findUnique({
    where: { id },
    select: { password: true },
  });

  if (!user) {
    throw new HttpError(404, 'No se encontró el usuario solicitado.');
  }

  const currentPasswordIsValid = await bcrypt.compare(currentPassword, user.password);

  if (!currentPasswordIsValid) {
    throw new HttpError(400, 'La contraseña actual no es correcta.');
  }

  await prisma.usuario.update({
    where: { id },
    data: { password: await bcrypt.hash(password, bcryptRounds) },
  });

  return { message: 'Contraseña actualizada correctamente.' };
}

export async function deleteUser(id, requesterId) {
  if (id === requesterId) {
    throw new HttpError(400, 'No puedes eliminar tu propia cuenta.');
  }

  try {
    await prisma.usuario.delete({ where: { id } });
    return { message: 'Usuario eliminado correctamente.' };
  } catch (error) {
    if (error.code === 'P2003') {
      throw new HttpError(409, 'No se puede eliminar porque tiene auditorías asignadas');
    }

    throw mapUserError(error);
  }
}
