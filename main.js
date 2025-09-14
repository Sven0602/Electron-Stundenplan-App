// main.js
import { app, BrowserWindow, ipcMain } from "electron";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import https from "node:https"; // Node-Core (im Main-Prozess sicher verfügbar)

const __filename = fileURLToPath(import.meta.url);
const __dirname  = dirname(__filename);

// === HIER dein persönliches Token eintragen ===
const TOKEN = "2886757fdafddef7954810139be9698d"; // <— ersetzen, falls anders
const BASE  = `https://intranet.bib.de/ical/${TOKEN}`;

const ICS_URLS = {
  GIO: `${BASE}/Gio`,
  LEM: `${BASE}/Lem`,
  SCB: `${BASE}/Scb`,
  SCC: `${BASE}/Scc`,
  SHO: `${BASE}/Sho`,
  NEM: `${BASE}/Nem`,
  GIN: `${BASE}/Gin`,
};

function fetchICS(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode && res.statusCode >= 400) {
        reject(new Error(`HTTP ${res.statusCode} für ${url}`));
        return;
      }
      let data = "";
      res.setEncoding("utf8");
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => resolve(data));
    }).on("error", reject);
  });
}

// IPC-Endpunkt: Renderer/Preload fragt → Main liefert ICS-Text
ipcMain.handle("get-ics", async (_evt, lecturerKey) => {
  const url = ICS_URLS[lecturerKey];
  if (!url) throw new Error("Unbekannter Dozent: " + lecturerKey);
  const ics = await fetchICS(url);
  return ics;
});

let win;
const createWindow = () => {
  win = new BrowserWindow({
    width: 1000,
    height: 680,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: join(__dirname, "preload.cjs")
    }
  });
  win.loadFile("index.html");
};

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
