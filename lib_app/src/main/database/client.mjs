import mysql from 'mysql2/promise'

export function createPool(config) {
  return mysql.createPool({
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
    database: config.database,
    connectionLimit: 10,
    connectTimeout: 5000,
    dateStrings: true,
    decimalNumbers: true,
    charset: 'utf8mb4',
    flags: ['FOUND_ROWS']
  })
}

// MySQL returns a promise. then() runs when the query has finished.
export function execute(pool, query, params = []) {
  return pool.execute(query, params ?? []).then(function (result) {
    return result[0]
  })
}

export function select(pool, query, params = []) {
  return execute(pool, query, params)
}

export function selectOne(pool, query, params = []) {
  return select(pool, query, params).then(function (rows) {
    return rows[0] ?? null
  })
}

export function testConnection(pool) {
  return selectOne(pool, 'SELECT 1 AS connected').then(function () {
    return { connected: true }
  })
}

// Save all queries together. If one fails, undo the changes.
export function transaction(pool, action, readOnly = false) {
  return pool.getConnection().then(function (connection) {
    let isolation = 'SET TRANSACTION ISOLATION LEVEL READ COMMITTED'
    if (readOnly) {
      isolation = 'SET TRANSACTION ISOLATION LEVEL REPEATABLE READ'
    }

    return connection
      .query('SET SESSION innodb_lock_wait_timeout = 5')
      .then(function () {
        return connection.query(isolation)
      })
      .then(function () {
        return connection.beginTransaction()
      })
      .then(function () {
        return action(connection)
      })
      .then(function (result) {
        return connection.commit().then(function () {
          return result
        })
      })
      .catch(function (error) {
        return connection
          .rollback()
          .catch(function () {
            // Keep the original error if MySQL disconnected.
          })
          .then(function () {
            throw error
          })
      })
      .finally(function () {
        connection.release()
      })
  })
}
