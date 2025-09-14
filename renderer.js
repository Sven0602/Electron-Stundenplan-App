// renderer.js

// Luxon kommt per CDN in index.html:
// <script src="https://cdn.jsdelivr.net/npm/luxon@3/build/global/luxon.min.js"></script>
// ical.js kommt ebenfalls per CDN:
// <script src="https://cdn.jsdelivr.net/npm/ical.js@1/build/ical.min.js"></script>

const DateTime = luxon.DateTime;

// --------- Konfiguration (wie in deiner Tkinter-App) ----------
const days = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag"];
const blocks = [
  "1. 8:00-9:30",
  "2. 9:45-11:15",
  "3. 11:30-13:00",
  "4. 13:45-15:15",
  "5. 15:30-17:00"
];
const weekdayMap = { 1:"Montag", 2:"Dienstag", 3:"Mittwoch", 4:"Donnerstag", 5:"Freitag", 6:"Samstag", 7:"Sonntag" };

// --------- DOM-Referenzen ----------
const grid = document.getElementById("grid");
const lecturerSel = document.getElementById("lecturer");

// --------- Grid aufbauen ----------
grid.append(divHead("Block"));
for (const d of days) grid.append(divHead(d));

// Zeilen: links die Blockzeiten + 5 Spalten für Mo–Fr
for (let row = 0; row < blocks.length; row++) {
  grid.append(divCell(blocks[row], "time"));
  for (let col = 0; col < days.length; col++) {
    const cell = divCell("", "cell");
    cell.dataset.day = days[col];
    cell.dataset.blockIndex = String(row);
    grid.append(cell);
  }
}

// --------- Hilfsfunktionen ----------
function divHead(text){
  const d = document.createElement("div");
  d.className = "head";
  d.textContent = text;
  return d;
}
function divCell(text, cls){
  const d = document.createElement("div");
  d.className = cls;
  d.textContent = text;
  return d;
}
function clearGrid(){
  for (const c of grid.querySelectorAll(".cell")) c.textContent = "";
}

function thisWeekRange(){
  // Luxon: startOf('week') ist Sonntag → +1 Tag = Montag 00:00
  const now   = DateTime.local();
  const start = now.startOf("week").plus({ days: 1 });
  const end   = start.plus({ days: 6, hours: 23, minutes: 59, seconds: 59 });
  return { start, end };
}

function blockStart(blockStr){
  // "1. 8:00-9:30" → "8:00" → {h,m}
  const times = blockStr.split(" ")[1];
  const startStr = times.split("-")[0].trim();
  const [h, m] = startStr.split(":").map(Number);
  return { h, m };
}

function placeEvent(title, startDT){
  // startDT ist Luxon DateTime (lokal)
  const eventWeekday = weekdayMap[startDT.weekday];
  if (!days.includes(eventWeekday)) return;

  for (let bi = 0; bi < blocks.length; bi++){
    const { h, m } = blockStart(blocks[bi]);
    const blockStartDT = startDT.set({ hour: h, minute: m, second: 0, millisecond: 0 });
    const diffMin = Math.abs(startDT.diff(blockStartDT, "minutes").minutes);
    if (diffMin <= 15){
      const cell = grid.querySelector(`.cell[data-day="${eventWeekday}"][data-block-index="${bi}"]`);
      if (cell) {
        cell.textContent = (cell.textContent ? cell.textContent + "\n" : "") + title;
      }
      break;
    }
  }
}

// --------- ICS laden & parsen (über Preload + ical.js) ----------
async function loadSchedule(lecturer){
  try {
    clearGrid();

    // 1) ICS als Text vom Preload holen (Node https → kein CORS)
    const icsText = await window.api.getIcsForLecturer(lecturer);

    // 2) ical.js: ICS → jCal → Komponenten
    const jcal = ICAL.parse(icsText);
    const comp = new ICAL.Component(jcal);
    const vevents = comp.getAllSubcomponents("vevent");

    const { start, end } = thisWeekRange();

    // 3) Alle Events der Woche eintragen
    for (const ve of vevents){
      const ev = new ICAL.Event(ve);
      if (!ev.startDate) continue;

      // JS Date → Luxon (lokal)
      const startDT = DateTime.fromJSDate(ev.startDate.toJSDate()).toLocal();
      if (startDT < start || startDT > end) continue;

      const title = ev.summary || "";
      placeEvent(title, startDT);
    }
  } catch (err) {
    console.error("Fehler beim Laden/Parsen:", err);
  }
}

// --------- Initial & Dropdown-Handler ----------
loadSchedule(lecturerSel.value).catch(console.error);
lecturerSel.addEventListener("change", () => {
  loadSchedule(lecturerSel.value).catch(console.error);
});
