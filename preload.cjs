// preload.cjs
const { contextBridge, ipcRenderer } = require("electron");

// API für den Renderer: ICS vom Main-Prozess holen
contextBridge.exposeInMainWorld("api", {
  getIcsForLecturer: (key) => ipcRenderer.invoke("get-ics", key)
});

console.log("[preload] API exposed → window.api.getIcsForLecturer");
