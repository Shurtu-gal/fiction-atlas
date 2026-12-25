// Chart coordinates, target elevation, camera distance and angles in radians.
// The first nineteen match the wide Castle Black studies. Keep the four
// plate crops separate: their aspect ratio changes the visible composition.
function view(label, mode, x, y, z, distance, pitch = 0, yaw = 0, width = 1440, height = 900) {
  return { label, mode, width, height, pose: { x, y, z, distance, pitch, yaw } };
}
export const wallViews = {
  march: view('Across the march', 'site', 183.44, 3.35, 83.9, 25.6, 1.075, 0.72),
  inn: view('Inn', 'site', 183.5, 1.31, 90.62, 6.1, 1.03, 0.24),
  gate: view('Gate', 'site', 183.45, 3.1, 84, 16.5, 1.06, 0.09),
  arrival: view('Road approach', 'site', 183.44, 2.6, 87.4, 22, 1.11, 0.51),
  tall: view('Tower profile', 'site', 183.07, 2.19, 82.32, 6.4, 1.04, 0.63),
  village: view('Village', 'site', 183.14, 1.14, 90.69, 12.45, 0.7, -0.22),
  hall: view('Hall', 'site', 182.2, 2.14, 82.57, 4.57, 0.97, 0.62),
  northPlate: view('Regional map', 'chart', 166, 0, 55, 133),
  beyond: view('Beyond the Wall', 'chart', 172, 0, 48, 180),
  line: view('Wall alignment', 'chart', 182, 0, 78, 72),
  northClose: view('Northern woods', 'chart', 184, 0, 64, 41),
  pass: view('Pass', 'ground', 178, 1.75, 57, 68, 0.89, 0.4),
  canopy: view('Canopy', 'ground', 185, 1.75, 63, 21, 0.99, -0.43),
  needles: view('Snow on needles', 'ground', 186, 1.75, 66, 11, 1.02, 0.43),
  woods: view('Clearing', 'site', 184, 3.56, 81, 16.2, 0.82, 2.85),
  road: view('Kingsroad', 'site', 183.44, 2.55, 86.22, 13.5, 0.99, 0.09),
  hamlet: view('Mole’s Town', 'site', 183.44, 1.77, 87.54, 6.2, 1.11, -0.65),
  sentries: view('Sentries', 'site', 183.44, 3.56, 80.5, 9.5, 0.77, 2.94),
  station: view('Winch station', 'site', 183.44, 3.56, 82, 24, 0.95, 0.29),
  northB: view('Northern plate', 'chart', 174, 0, 48, 197, 0, 0, 810, 1215),
  towerB: view('Lord Commander’s Tower', 'site', 182.92, 2.08, 82.58, 6.5, 1.05, 0.39, 1100, 880),
  wall: view('Wall and castle', 'site', 181.99, 2.93, 84.36, 24, 0.99, 0.58, 960, 1200),
  portrait: view('Ice face', 'site', 183.21, 3.53, 81.81, 11.59, 1.19, 0.59, 810, 1215),
};
