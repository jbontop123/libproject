import { createLibraryDatabase, publicDatabaseError } from '../src/main/database/library.mjs'
const db = createLibraryDatabase(process.cwd())
try {
  const data = await db.snapshot()
  console.log(
    'MySQL connected. Record counts:',
    Object.fromEntries(Object.entries(data).map(([name, rows]) => [name, rows.length]))
  )
} catch (error) {
  console.error(publicDatabaseError(error))
  process.exitCode = 1
} finally {
  await db.close()
}
