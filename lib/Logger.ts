/**
 * Copyright (c) 2026-present Pixelrunner (https://pixelrunner.dev)
 * Distributed under the Creative Commons Attribution-NonCommercial-NoDerivatives 4.0
 * International license (CC BY-NC-ND 4.0). To view a copy of this license, visit
 * https://creativecommons.org/licenses/by-nc-nd/4.0/.
 *
 * @copyright Pixelrunner (https://pixelrunner.dev)
 * @license CC-BY-NC-ND-4.0
 */

import { env } from 'node:process';
import { join } from 'node:path';

import { addColors, createLogger, format, transports } from 'winston';

import { getDir } from './utils/PathUtils.js';

const consoleFormat = format.printf(({ level, message, timestamp }): string =>
  `${timestamp} [${level}](${env.npm_package_config_project_name}): ${message}`);

const logDir = env.LOG_DIR || getDir({ pathSuffix: './logs' });

export const DEFAULT_LOG_FILE_MAX_BYTES = 8 * 1024 * 1024;
export const LOG_FILE_MAX_FILES = 2;

// Log files often live on a RAM-backed tmpfs: cap and rotate them so they never fill it.
export function getLogFileMaxBytes(value = env.PIXELRUNNER_LOG_FILE_MAX_BYTES): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : DEFAULT_LOG_FILE_MAX_BYTES;
}

const fileRotation = { maxsize: getLogFileMaxBytes(), maxFiles: LOG_FILE_MAX_FILES, tailable: true };

export const logger = createLogger({
  level: env.LOG_LEVEL ?? 'info',
  format: format.combine(
    format.timestamp(),
    format.label({ label: env.npm_package_config_project_name }),
    format.json()
  ),
  transports: [
    new transports.File({ filename: join(logDir, 'error.log'), level: 'error', ...fileRotation }),
    new transports.File({ filename: join(logDir, 'combined.log'), ...fileRotation })
  ]
});

if (env.NODE_ENV !== 'production') {
  addColors({ debug: 'cyan' });

  logger.add(
    new transports.Console({
      format: format.combine(
        format.label({ label: 'Pixelrunner' }),
        format.colorize(),
        format.timestamp(),
        format.splat(),
        consoleFormat
      )
    })
  );
}
