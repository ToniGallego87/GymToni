// La configuración de Expo más el identificador que Sentry mete en el bundle y
// en su source map, para enseñar un cuelgue con el archivo y la línea reales.
const { getSentryExpoConfig } = require('@sentry/react-native/metro');

module.exports = getSentryExpoConfig(__dirname);
