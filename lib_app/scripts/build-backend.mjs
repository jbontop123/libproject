import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, copyFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, resolve, basename } from 'node:path'
import { fileURLToPath } from 'node:url'

// Defaults match this laptop. Override these environment variables on another PC.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const compiler = process.env.CXX || 'C:/msys64/ucrt64/bin/g++.exe'
const mysqlHome = process.env.MYSQL_HOME || 'C:/Program Files/MySQL/MySQL Server 8.0'
const output = join(root, 'backend/bin')
if (!existsSync(compiler) || !existsSync(join(mysqlHome, 'include/mysql.h'))) {
  console.error('Install a C++ compiler and MySQL development files, or set CXX and MYSQL_HOME.')
  process.exit(1)
}
mkdirSync(output, { recursive: true })
const sources = ['main.cpp', 'database.cpp', 'books.cpp', 'members.cpp', 'loans.cpp']
const executable = join(output, 'library_backend.exe')
const inputs = [...sources, 'database.h', 'validation.h', 'vendor/nlohmann/json.hpp'].map((file) =>
  join(root, 'backend', file)
)
inputs.push(fileURLToPath(import.meta.url), join(mysqlHome, 'lib/libmysql.dll'))
const needsBuild =
  !existsSync(executable) ||
  inputs.some((file) => statSync(file).mtimeMs > statSync(executable).mtimeMs)
if (needsBuild) {
  const result = spawnSync(
    compiler,
    [
      '-std=c++17',
      '-O0',
      '-Wall',
      '-Wextra',
      '-static-libgcc',
      '-static-libstdc++',
      '-I',
      join(mysqlHome, 'include'),
      '-I',
      join(root, 'backend/vendor'),
      ...sources.map((file) => join(root, 'backend', file)),
      join(mysqlHome, 'lib/libmysql.dll'),
      '-o',
      join(output, 'library_backend.exe')
    ],
    {
      stdio: 'inherit',
      windowsHide: true,
      env: { ...process.env, PATH: `${dirname(compiler)};${process.env.PATH}` }
    }
  )
  if (result.error || result.status !== 0) {
    console.error('C++ compilation failed.')
    process.exit(1)
  }
}
// DLLs beside the executable are also copied into the packaged application.
const dependencies = [
  join(mysqlHome, 'lib/libmysql.dll'),
  join(mysqlHome, 'bin/libssl-3-x64.dll'),
  join(mysqlHome, 'bin/libcrypto-3-x64.dll'),
  join(dirname(compiler), 'libwinpthread-1.dll')
]
for (const file of dependencies) {
  if (!existsSync(file)) throw new Error(`Missing backend dependency: ${file}`)
  copyFileSync(file, join(output, basename(file)))
}
for (const file of readdirSync(mysqlHome).filter((name) => /^(LICENSE|README|INFO)/i.test(name)))
  copyFileSync(join(mysqlHome, file), join(output, file))
console.log('C++ backend built: backend/bin/library_backend.exe')
