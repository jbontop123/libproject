import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import dotenv from 'dotenv'

export function readDatabaseConfig(directory) {
  const file = join(directory, 'database.local.json')
  const local = existsSync(file)
    ? JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))
    : {}
  const envFile = join(directory, '.env')
  const env = existsSync(envFile) ? dotenv.parse(readFileSync(envFile)) : {}
  const config = {
    host: process.env.DB_HOST || env.DB_HOST || local.host || '127.0.0.1',
    port: Number(process.env.DB_PORT || env.DB_PORT || local.port || 3306),
    user: process.env.DB_USER || env.DB_USER || local.user || 'root',
    password: process.env.DB_PASSWORD ?? env.DB_PASSWORD ?? local.password,
    database: process.env.DB_NAME || env.DB_NAME || local.database || 'library_management'
  }
  if (config.password === undefined || config.password === 'ENTER_MYSQL_PASSWORD')
    throw new Error('CONFIG_REQUIRED')
  return config
}
