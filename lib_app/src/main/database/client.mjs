import mysql from 'mysql2/promise'

export function createPool(config) {
  return mysql.createPool({
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
    database: config.database,
    connectionLimit: 10
  })
}

export function execute(pool, query, params = []) {
  const [rows] = pool.execute(query, params ?? [])
  return rows
}

export function select(pool, query, params = []) {
  const [rows] = pool.query(query, params ?? [])
  return rows
}

export function selectOne(pool, query, params = []) {
  const [rows] = pool.query(query, params ?? [])
  return rows[0] ?? null
}
