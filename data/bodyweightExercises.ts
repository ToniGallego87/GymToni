/**
 * Ejercicios del catálogo que levantan el CUERPO, con la parte del peso
 * corporal que mueven: 1 colgado o en paralelas (dominadas, fondos,
 * muscle-ups, pino) y 0,65 con los pies apoyados (flexiones, fondos en banco,
 * remo invertido). Lo usa la puntuación de fuerza (`exerciseLoad`,
 * lib/progress.ts) para que el lastre se mida sobre tu peso y no sobre cero.
 *
 * Fuera a propósito: los asistidos y los de máquina o banda (ahí los kilos
 * apuntados son ayuda o ya son la carga entera) y los de pierna (una
 * sentadilla con barra tampoco cuenta el cuerpo). Las copias del catálogo van
 * por su principal (`canonicalCatalogId`).
 *
 * Vive aparte del JSON para no cargar el catálogo entero al arrancar.
 */
export const FULL_BODY_SHARE = 1;
export const SUPPORTED_BODY_SHARE = 0.65;

// prettier-ignore
const FULL_BODY = [
  // Dominadas
  '0139', '0140', '0253', '0466', '0467', '0627', '0638', '0651', '0652',
  '0670', '0678', '0688', '0720', '0841', '1326', '1327', '1367', '1429',
  '1763', '2987', '3290', '3292', '3293', '3418',
  // Muscle-ups
  '0558', '0631', '1401', '3286', '3312',
  // Fondos en paralelas, barra o anillas
  '0251', '0639', '0677', '0814', '1430', '1755', '1767', '2363', '2462',
  '3012', '3287', '3288', '3289', '3313',
  // Pino
  '0471',
];

// prettier-ignore
const SUPPORTED = [
  // Flexiones
  '0258', '0259', '0279', '0283', '0490', '0492', '0493', '0494', '0642',
  '0653', '0655', '0660', '0661', '0662', '0663', '0664', '0666', '0699',
  '0725', '0778', '0803', '0806', '1273', '1275', '1306', '1310', '1311',
  '1467', '1701', '2328', '2398', '3145', '3211', '3216', '3217', '3294',
  '3662', '3785',
  // Fondos en banco o en el suelo
  '0129', '0672', '0812', '0813', '0815', '0830', '1399', '1753', '1754',
  // Remo invertido
  '0498', '0499', '0808', '2298', '2300', '3019',
];

export const BODYWEIGHT_SHARE: Readonly<Record<string, number>> = {
  ...Object.fromEntries(FULL_BODY.map((id) => [id, FULL_BODY_SHARE])),
  ...Object.fromEntries(SUPPORTED.map((id) => [id, SUPPORTED_BODY_SHARE])),
};
