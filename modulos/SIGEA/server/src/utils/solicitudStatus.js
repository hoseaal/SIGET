export function aggregateSolicitudStatus(details = []) {
  if (details.length === 0) return 'EN_ESPERA';

  const statuses = details.map((detail) => detail.status);

  if (statuses.every((status) => status === 'VENCIDA')) return 'VENCIDA';
  if (statuses.some((status) => status === 'EN_ESPERA' || status === 'VENCIDA')) {
    return 'EN_ESPERA';
  }
  if (statuses.every((status) => status === 'DERIVADA')) return 'DERIVADA';
  if (statuses.some((status) => status === 'RESPONDIDA')) return 'RESPONDIDA';

  return 'RATIFICADA';
}
