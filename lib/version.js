// The Cloud's own version. Bump it before "Release Cloud": the release workflow
// publishes it as the GitHub release server-v<version>, and every Tods Cloud checks
// those releases to update itself.
export const SERVER_VERSION = '1.1.0';

// The oldest app build that works with this server. Apps older than this are asked to update.
export const MIN_APP_BUILD = 1;
