// Run with: electron scripts/electron-smoke.cjs (development verification only).
const { app, BrowserWindow } = require('electron')
const path = require('node:path')
app.setAppPath(path.join(__dirname, '..'))
const fs = require('node:fs')
const config = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../database.local.json'), 'utf8').replace(/^\uFEFF/, '')
)
// Supply credentials in-process only; never print them or place them in renderer code.
process.env.DB_HOST = config.host
process.env.DB_PORT = String(config.port)
process.env.DB_USER = config.user
process.env.DB_PASSWORD = config.password
process.env.DB_NAME = config.database
let checked = false
const timeout = setTimeout(() => {
  console.error('Electron verification timed out.')
  app.exit(1)
}, 30000)
app.on('browser-window-created', (_, window) => {
  window.on('show', () => window.hide())
  window.webContents.once('did-finish-load', async () => {
    if (checked) return
    checked = true
    try {
      const result = await window.webContents.executeJavaScript(`(async () => {
        const result = await window.api.library.load();
        if (!result.ok) throw new Error(result.error);
        return Object.fromEntries(Object.entries(result.data).map(([name, rows]) => [name, rows.length]));
      })()`)
      console.log('Electron preload + IPC + MySQL:', JSON.stringify(result))
      for (const [route, heading] of [
        ['/books', 'Add Book'],
        ['/members', 'Add Member'],
        ['/loans', 'Loan Date']
      ]) {
        await window.webContents.executeJavaScript(
          `window.location.hash = ${JSON.stringify(route)}`
        )
        let found = false
        for (let attempt = 0; attempt < 50; attempt++) {
          found = await window.webContents.executeJavaScript(
            `document.body.innerText.includes(${JSON.stringify(heading)})`
          )
          if (found) break
          await new Promise((resolve) => setTimeout(resolve, 100))
        }
        if (!found) throw new Error('Page did not render: ' + route)
        console.log('Rendered route:', route)
      }
      clearTimeout(timeout)
      for (const win of BrowserWindow.getAllWindows()) win.destroy()
      app.quit()
    } catch (error) {
      console.error('Electron verification failed:', error.message)
      app.exit(1)
    }
  })
})
require('../out/main/index.js')
