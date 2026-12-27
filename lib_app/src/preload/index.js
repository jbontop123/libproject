import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

// Custom APIs for renderer
const api = {
  library: {
    search: (input) => ipcRenderer.invoke('library:search', input),
    testConnection: () => ipcRenderer.invoke('library:test-connection'),
    load: () => ipcRenderer.invoke('library:load'),
    addBook: (book) => ipcRenderer.invoke('library:add-book', book),
    deleteBook: (id) => ipcRenderer.invoke('library:delete-book', id),
    updateBook: (input) => ipcRenderer.invoke('library:update-book', input),
    addMember: (input) => ipcRenderer.invoke('library:add-member', input),
    updateMember: (input) => ipcRenderer.invoke('library:update-member', input),
    deleteMember: (id) => ipcRenderer.invoke('library:delete-member', id),
    issueLoan: (input) => ipcRenderer.invoke('library:issue-loan', input),
    returnLoan: (input) => ipcRenderer.invoke('library:return-loan', input),
    recordPayment: (input) => ipcRenderer.invoke('library:record-payment', input)
  }
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  window.electron = electronAPI
  window.api = api
}
