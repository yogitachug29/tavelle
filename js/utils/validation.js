import { BRAND } from '../config.js';

export function validateBackupPayload(payload) {
  if (!payload || typeof payload !== 'object') {
    return { valid: false, reason: 'Backup file is empty or unreadable.' };
  }
  if (!BRAND.legacyNames.includes(payload.app)) {
    return { valid: false, reason: 'Unrecognized backup app identifier.' };
  }
  return { valid: true };
}