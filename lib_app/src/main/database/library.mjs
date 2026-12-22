import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { readDatabaseConfig } from './config.mjs'
export { readDatabaseConfig } from './config.mjs'

export function publicDatabaseError(error) {
  if (error.message === 'CONFIG_REQUIRED')
    return 'Enter your MySQL password in database.local.json, then retry.'
  if (error.backendMessage) return error.message
  return 'The C++ backend could not complete the request. Check the connection and retry.'
}
function backendError(message, code = 'BACKEND_ERROR') {
  const error = new Error(message)
  error.code = code
  error.backendMessage = true
  return error
}

// This file is now only a bridge. ALL SQL and validation live in backend/*.cpp.
// One short-lived process per request keeps stdin/stdout and transactions simple.
export function createLibraryDatabase(
  directory,
  backendDirectory = join(directory, 'backend', 'bin')
) {
  const executable = join(backendDirectory, 'library_backend.exe')
  const children = new Set()
  let closed = false
  function request(operation, input = null) {
    if (closed) return Promise.reject(backendError('The database connection is closing.'))
    if (!existsSync(executable))
      return Promise.reject(
        backendError('Build the C++ backend with npm run build:backend, then restart Electron.')
      )
    if (children.size >= 8)
      return Promise.reject(backendError('Too many database requests. Please try again.'))
    let payload
    try {
      payload = JSON.stringify({ operation, input, config: readDatabaseConfig(directory) }) + '\n'
    } catch (error) {
      return Promise.reject(error)
    }
    if (Buffer.byteLength(payload) > 1024 * 1024)
      return Promise.reject(backendError('The request is too large.'))
    return new Promise((resolve, reject) => {
      const child = spawn(executable, [], {
        cwd: backendDirectory,
        windowsHide: true,
        shell: false,
        stdio: ['pipe', 'pipe', 'pipe']
      })
      children.add(child)
      const chunks = []
      let bytes = 0
      let settled = false
      function finish(error, result) {
        if (settled) return
        settled = true
        clearTimeout(timer)
        if (error) reject(error)
        else resolve(result)
      }
      const timer = setTimeout(() => {
        child.kill()
        finish(
          backendError(
            'The C++ backend timed out. Refresh records before retrying a write; it may have completed.'
          )
        )
      }, 30000)
      child.on('error', () =>
        finish(
          backendError(
            'Could not start the C++ backend. Rebuild it and check its DLL dependencies.'
          )
        )
      )
      child.stdout.on('data', (chunk) => {
        bytes += chunk.length
        if (bytes > 16 * 1024 * 1024) {
          child.kill()
          finish(backendError('The backend response is too large to display.'))
        } else chunks.push(chunk)
      })
      // Never forward raw native-process output into logs or the renderer.
      child.stderr.resume()
      child.stdin.on('error', () =>
        finish(
          backendError('The C++ backend closed unexpectedly. Refresh before retrying a write.')
        )
      )
      child.on('close', (code) => {
        children.delete(child)
        if (settled) return
        if (code !== 0) {
          finish(
            backendError(
              'The C++ backend stopped unexpectedly. Check its DLL dependencies and refresh before retrying.'
            )
          )
          return
        }
        try {
          const reply = JSON.parse(Buffer.concat(chunks).toString('utf8'))
          if (reply.ok === true) finish(null, reply.data)
          else finish(backendError(reply.error || 'The database operation failed.', reply.code))
        } catch {
          finish(
            backendError('Invalid reply from the C++ backend. Refresh before retrying a write.')
          )
        }
      })
      child.stdin.end(payload)
    })
  }
  return {
    snapshot: () => request('snapshot'),
    addBook: (input) => request('addBook', input),
    updateBook: (input) => request('updateBook', input),
    deleteBook: (input) => request('deleteBook', input),
    addMember: (input) => request('addMember', input),
    updateMember: (input) => request('updateMember', input),
    deleteMember: (input) => request('deleteMember', input),
    issueLoan: (input) => request('issueLoan', input),
    returnLoan: (input) => request('returnLoan', input),
    recordPayment: (input) => request('recordPayment', input),
    async close() {
      closed = true
      for (const child of children) child.kill()
    }
  }
}
