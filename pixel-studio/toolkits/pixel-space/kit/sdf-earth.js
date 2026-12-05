// The Earth seen from space, as a render3d sky (kit/sdf.js): an analytic ray-sphere Earth with hand-drawn continents (coarse
// atlas polygons, rastered once), oceans with a sun glint, latitude-banded land (forest, desert, ice), drifting clouds, a warm band
// along the line between day and night, amber city lights on the night side, a layered atmosphere on the limb (blue on the day side;
// red, orange, gold, pale and blue bands where the limb meets the sunrise; a faint green airglow line on the night side), one-pixel
// stars and the Sun's disc. Works from low orbit (the curved limb filling the frame) out to a whole globe. Objects drawn by render3d
// (a station, a pin) sit in front of it; scenes test occlusion behind the globe with earthHit().
//
// Frames: Earth-fixed coordinates have +y through the North Pole and longitude 0 on +z, east towards +x; `spin` (rad) turns the
// Earth eastward about +y (world = rotY(spin) * earthFixed). Units are the scene's (R = 6371 gives kilometres).
//
//   const sky = earthSky({ eye: cam.pos, R: 6371, sunDir, spin, t });
//   render3d(fb, { camera: cam, light, sky, objects });
//   sunGlare(fb, cam, sunDir, { eye: cam.pos, R: 6371 });   // starburst where the Sun shows (dimmed as the limb covers it)
//   const p = lonLatToWorld(-74, 40.7, { R: 6371, spin });     // New York on the globe
//
// Pure functions of their arguments; nothing reads a clock. The land mask is built once at load (deterministic).
import { fbm3, noise3, hash3, clamp01, mixCol, smoothstep, makeCamera } from "./sdf.js";
import { starSky } from "./sdf-planet.js";

const { sqrt, abs, floor, sin, cos, atan2, asin, PI, max, min, exp } = Math;
const DEG = PI / 180;
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const nrm = (a) => { const l = sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// ---------------------------------------------------------------- land: coarse atlas outlines (lon, lat), closed rings, even-odd fill
const NAM = [[-168, 66], [-162, 70], [-156, 71.3], [-141, 69.7], [-128, 70], [-115, 68.6], [-95, 69.5], [-85, 69.8], [-82, 66], [-88, 64], [-94, 59], [-92, 57], [-82, 55], [-79, 51.5], [-79, 57], [-77, 60.5], [-70, 61], [-64, 60], [-61, 56], [-56, 52], [-60, 47.5], [-65, 49], [-66, 45], [-70, 43.5], [-70, 41.7], [-74, 40.5], [-76, 38], [-76, 35], [-81, 31.5], [-80, 27], [-80.5, 25.2], [-82, 26.5], [-83, 29.5], [-85, 30], [-89, 30.2], [-94, 29.6], [-97, 27.5], [-97.5, 25], [-97.8, 22], [-96, 19], [-94.5, 18.2], [-91, 18.6], [-90.5, 21], [-87, 21.5], [-88, 18], [-88.5, 16], [-84, 15.5], [-83.5, 11], [-81.5, 9], [-79.5, 9.5], [-77.5, 8.5], [-78, 7.5], [-80.5, 7.3], [-82, 8.2], [-85.7, 10], [-87.5, 13], [-91, 14], [-94, 16], [-97, 15.8], [-101, 17.3], [-105.5, 20], [-105.5, 22.5], [-109, 25.5], [-112.5, 29.5], [-114.7, 31.7], [-114, 30], [-112, 27], [-109.5, 23], [-110.5, 23.5], [-112.5, 26.5], [-114.5, 28.5], [-116, 31], [-117.2, 32.7], [-118.5, 34], [-120.6, 34.6], [-122.5, 37.5], [-124, 40.5], [-124.2, 43], [-124, 46.3], [-124.7, 48.4], [-123, 49], [-127, 50.5], [-130, 54.5], [-133, 57.5], [-137, 58.5], [-140, 59.8], [-146, 60.5], [-152, 59], [-154, 57.5], [-158, 56.5], [-162, 55], [-164.5, 54.5], [-160, 56.8], [-157.5, 58.7], [-162, 59.5], [-165, 60.5], [-165, 62.5], [-164, 63.5], [-166, 64.5]];
const GRL = [[-73, 78], [-66, 80.5], [-55, 82], [-35, 83.5], [-20, 82], [-18, 77], [-20, 72], [-22, 70], [-26, 68.5], [-33, 66.5], [-40, 65], [-43, 60], [-48, 61], [-51, 64], [-54, 67], [-55, 70.5], [-58, 75.5], [-66, 76.5]];
const SAM = [[-77.5, 8.5], [-75, 10.8], [-71.5, 12.3], [-68, 10.5], [-63, 10.6], [-60, 8.5], [-57, 6], [-52, 4.8], [-50, 1.5], [-48, -1], [-44.5, -2.5], [-40, -3], [-35, -5.5], [-35, -9], [-37.5, -12.5], [-39, -15], [-39.5, -19], [-41, -22.2], [-44, -23], [-48, -25.5], [-48.5, -28.5], [-51, -31], [-53, -33.8], [-56, -34.9], [-57.5, -36.5], [-57, -38.5], [-62, -39], [-62.5, -41], [-65, -42], [-64, -45], [-67.5, -46.5], [-66, -48], [-68.5, -51], [-68.5, -53.5], [-66.5, -55], [-71, -55.2], [-74.5, -52], [-75.5, -47], [-74, -43], [-73.5, -38], [-71.5, -32], [-71.5, -28], [-70.3, -23], [-70.2, -18.5], [-72, -17], [-76, -14], [-77.5, -11.5], [-79.5, -7.5], [-81.2, -5.5], [-80, -2.5], [-80.5, 0], [-79.5, 1.5], [-78.5, 2.5], [-77.5, 4.5], [-77.3, 7]];
const AFR = [[-17, 21], [-16.5, 24], [-14.5, 26], [-13, 27.8], [-10, 29.5], [-9.5, 32], [-6.5, 34], [-5.9, 35.8], [-2, 35.1], [3, 36.8], [10, 37.2], [11, 35], [10.2, 34], [11.5, 33], [15.5, 32.3], [20, 30.9], [20.5, 32.5], [23, 32.6], [25, 31.7], [29, 30.9], [32.3, 31.2], [34, 27.5], [35.5, 24], [37.2, 21], [38.5, 18], [39.7, 15.5], [42.5, 13], [43.3, 11.5], [46, 10.7], [51.2, 11.8], [51, 10.4], [49, 6], [46, 2], [43, -1], [41, -2.5], [39.5, -5], [39.3, -8], [40.4, -10.5], [40.5, -15], [37, -17.8], [35, -20], [35.5, -24], [32.8, -26], [32.4, -28.6], [30, -31.3], [27.5, -33.5], [25, -34], [22, -34.3], [20, -34.8], [18.4, -34], [18.2, -31.5], [16.5, -28.6], [15, -26.5], [14.5, -22.5], [11.8, -17.3], [12.2, -13.5], [13.5, -11], [12.3, -6], [11.8, -3.5], [9.3, -0.5], [9.5, 1.5], [9.8, 3.5], [8.5, 4.5], [6, 4.3], [4, 6.3], [1.5, 6.1], [-2, 4.8], [-4.5, 5.2], [-7.5, 4.4], [-9.5, 5.5], [-11.5, 7], [-13.3, 8.8], [-15, 10.9], [-16.7, 12.5], [-17.5, 14.7], [-16.2, 19]];
const MDG = [[49.3, -12], [50.5, -15.5], [49.5, -17.5], [48, -22], [47, -25], [45, -25.5], [43.6, -23], [44, -20], [44.3, -16.5], [46.5, -15.5], [48, -13.5]];
const EUR = [[-9, 43], [-9.5, 39], [-8.9, 37], [-6, 36.2], [-5.3, 36.1], [-2, 36.8], [0, 38.7], [-0.2, 39.7], [3.2, 41.9], [3.1, 43.3], [6, 43.1], [8.7, 44.3], [10.3, 43.5], [12.3, 41.7], [15.6, 40], [15.6, 38], [16.5, 38.4], [17.2, 39.4], [16.8, 40.4], [18.5, 40.2], [15.9, 41.9], [13.7, 43.7], [12.3, 44.6], [12.4, 45.4], [13.7, 45.6], [15.2, 44.3], [17.5, 43], [19.5, 41.8], [19.3, 40.4], [21.1, 38.3], [22.5, 36.4], [23.2, 38.2], [22.6, 40.2], [22.9, 40.6], [24, 40.9], [26.3, 40.1], [26.7, 38.4], [27.4, 37], [28.3, 36.7], [30.6, 36.8], [32.8, 36.1], [34.6, 36.8], [36, 36.6], [35.9, 35.5], [35.5, 33.8], [34.9, 32.3], [34.2, 31.3], [34.9, 29.5], [35, 28], [36.5, 26], [38, 24], [39.2, 21.5], [40.8, 19], [42.5, 16.5], [42.8, 14.5], [43.5, 12.7], [45, 12.8], [48.5, 14], [52, 15.6], [55, 17], [57, 18.8], [58.7, 20.5], [59.8, 22.5], [58.5, 23.7], [56.4, 24.9], [56, 26.3], [54.5, 24.3], [51.6, 24.5], [51.5, 26], [50.1, 26.2], [48.5, 28.5], [48, 30], [50, 30.1], [51.5, 27.9], [53.7, 26.8], [56, 27.1], [57.3, 25.8], [61.5, 25.2], [66.5, 25.4], [67.3, 24.4], [68.7, 23.3], [70, 22.5], [72.6, 21.3], [72.9, 19], [73.4, 16], [74.6, 13], [76, 10], [77.5, 8.1], [78.3, 9], [79.9, 10.4], [80.3, 13.5], [80.2, 15.9], [82.3, 16.6], [85, 19.4], [87, 21.5], [88.9, 22], [91.8, 22.4], [92.3, 20.7], [94.3, 18.8], [94.3, 16], [97.6, 16.6], [97.7, 14.8], [98.6, 12], [98.3, 9], [98.3, 7.9], [100.3, 5.3], [101.3, 2.8], [103.5, 1.3], [104.2, 1.4], [103.4, 4.8], [102.2, 6.2], [100.5, 7.2], [99.9, 9.3], [99.2, 10.5], [100, 13.4], [100.9, 13.4], [102.5, 12.2], [104.8, 10.5], [105, 8.7], [106.7, 10.4], [109, 11.7], [109.3, 13.3], [108.8, 15.4], [106.5, 17.7], [105.8, 19], [106.8, 20.7], [108.5, 21.6], [110.5, 20.4], [111.5, 21.6], [113.6, 22.3], [116.5, 22.9], [118.5, 24.6], [119.6, 26], [120.5, 28], [121.9, 30.8], [121, 32.3], [120.3, 34.3], [119.2, 35], [120.6, 36.5], [122.5, 37.4], [121, 37.8], [119, 37.2], [118, 38.3], [117.6, 39], [119.5, 40], [121.6, 40.9], [122.5, 40.4], [124.3, 39.9], [125.2, 37.8], [126.5, 34.4], [129.3, 35.2], [129.4, 37], [128.4, 38.6], [127.5, 39.8], [129.7, 40.9], [130.7, 42.3], [133, 42.8], [135.5, 43.9], [138.2, 46.5], [140.3, 48.5], [140.5, 51], [141.4, 53.3], [137.6, 54], [135.2, 54.8], [137.8, 56.5], [142.3, 59.3], [148.5, 59.4], [152.3, 59], [155, 59.3], [156.8, 61.6], [160, 61.8], [163, 60.5], [162.5, 57.5], [160, 53], [156.7, 51], [155.6, 56], [157.5, 60], [164, 62.5], [170, 60], [173, 61.7], [179.9, 62.5], [179.9, 69.5], [170, 70], [160, 70.5], [152, 70.9], [143, 72.7], [132, 71.6], [128, 73], [118, 73.6], [113, 73.7], [109, 76.6], [104, 77.7], [98, 76], [90, 75.6], [85, 74], [80, 73.5], [78, 72.3], [72.8, 72.8], [68.5, 73], [69.4, 68.5], [66, 69.3], [60.5, 68.8], [55, 68.4], [48, 67.6], [44, 68.5], [40.2, 67.7], [41, 66.5], [36.5, 66.2], [33.4, 66.5], [34.5, 64.5], [37, 63.8], [38, 64.7], [40.5, 64.5], [38.5, 66.1], [41, 67.5], [38, 68.8], [33, 69.3], [30, 70], [25, 71], [20, 70], [16, 68.5], [13, 66.5], [12.4, 65], [10.5, 63.5], [5, 62], [5, 59], [6.5, 58], [8, 58], [10.5, 59.4], [11.2, 58.9], [12, 57.6], [12.7, 56.2], [14.2, 55.4], [16.4, 56.6], [16.5, 57.9], [18.8, 59.7], [17.3, 61], [17.4, 62.5], [20.5, 63.8], [21.5, 65.4], [25.3, 65.6], [24.5, 64.8], [21.5, 62.8], [21.4, 60.6], [23, 60], [26.5, 60.4], [29.9, 60.6], [28, 59.5], [23.5, 59.2], [23.4, 57.9], [24.1, 57.2], [21.5, 57.4], [21, 56], [21.2, 55.2], [19.6, 54.4], [18.6, 54.6], [16.6, 54.5], [14.2, 53.9], [11.3, 54.1], [9.9, 54.8], [10.5, 56.4], [10.6, 57.7], [8.6, 57.1], [8.1, 55.5], [8.6, 53.6], [7, 53.4], [5, 52.9], [4.2, 51.4], [2.5, 51.1], [1.6, 50.2], [0.2, 49.7], [-1.3, 49.6], [-1.9, 48.7], [-4.7, 48.4], [-2.7, 47.5], [-2, 46.6], [-1.2, 44.5], [-1.8, 43.4], [-4, 43.4], [-7.8, 43.7]];
const BLACK_SEA = [[28, 41.5], [31.2, 41.1], [35, 42], [38, 40.9], [41.5, 41.5], [41.5, 42.5], [38, 44.5], [35, 45.6], [33.5, 44.5], [32.5, 45.4], [30.5, 46.5], [29.7, 45.2], [28.7, 44.2], [28, 42.8]];
const CASPIAN = [[47, 45], [49.4, 46.6], [52, 46.7], [53.2, 45], [51.3, 44.3], [52.7, 41.7], [54, 40.9], [53.9, 38.8], [53, 37.3], [50.3, 37.2], [49, 38.3], [49.5, 40.4], [47.5, 42.8]];
const ISLANDS = [
  [[-5.7, 50], [-3, 50.6], [1.4, 51.2], [1.7, 52.7], [0.2, 53.5], [-0.6, 54.5], [-1.6, 55.6], [-2.1, 57.6], [-3.3, 58.6], [-5, 58.6], [-6.2, 57.4], [-5.6, 55.5], [-4.8, 54.8], [-3.3, 54.9], [-3, 53.4], [-4.6, 53.3], [-4.2, 52.3], [-5.2, 51.7], [-3.6, 51.5]],
  [[-6, 52.2], [-6.2, 53.9], [-5.7, 54.6], [-7.3, 55.3], [-8.5, 54.4], [-10, 53.9], [-9.9, 52], [-8, 51.6]],
  [[-22.5, 65.5], [-21.5, 64.4], [-18, 63.4], [-14.5, 64.3], [-13.6, 65.5], [-15, 66.4], [-18.5, 66.2], [-22.5, 66.4]],
  [[130, 31.5], [131.5, 31.5], [132, 33.8], [135.2, 33.5], [136.9, 34.3], [138.8, 34.6], [140.8, 35.7], [141, 38.3], [142, 39.6], [141.4, 41.4], [143.3, 42], [145.5, 43.3], [141.7, 45.4], [140, 43.3], [140.3, 41.5], [139.9, 40], [139.4, 38.2], [136.8, 37.3], [136, 35.6], [133, 35.5], [131, 34.4]],
  [[79.8, 9.7], [81.8, 7.5], [81.2, 6.1], [80, 6.1]],
  [[120.1, 23], [121, 25.2], [121.9, 24.9], [120.8, 22]],
  [[120, 18.5], [122.3, 18.5], [122, 14], [124, 12.5], [126.5, 7.5], [125.5, 5.8], [122, 7], [123.5, 10], [121.5, 13.5], [120, 14.5]],
  [[109, 1.5], [111, 2], [113, 3.5], [116, 6.9], [118.5, 5], [118, 1], [117.5, -1], [116, -3.8], [114, -3.5], [110.2, -2.9], [109, -0.5]],
  [[95.3, 5.6], [98.5, 3.8], [103.8, -1], [106, -3], [105.8, -5.8], [104.5, -5.9], [101, -2.5], [98.5, 0.5]],
  [[105.2, -6.8], [108.5, -6.4], [112.5, -6.9], [114.6, -7.8], [110, -8.2], [106.5, -7.4]],
  [[119.5, -5.5], [120.5, -1], [121, 1.2], [124.9, 1.5], [121.5, -1.5], [123.4, -5.5], [121, -3]],
  [[131, -1.3], [134, -0.8], [138, -1.6], [141, -2.6], [144.5, -3.8], [147.5, -6], [150.8, -10.3], [147, -10], [143.5, -9], [142, -9.2], [138.5, -8.3], [137.8, -5.3], [133.4, -4], [132, -2.8]],
  [[113.4, -22], [114, -26.5], [115, -30], [115, -34], [118, -35], [123.5, -33.9], [126, -32.3], [131, -31.5], [134.3, -32.6], [136, -35], [138.5, -34.8], [138.2, -33], [137.8, -35.6], [140, -37.5], [143.5, -38.8], [146.3, -39.1], [150, -37.5], [151, -34], [152.9, -31], [153.6, -28.2], [153, -25.3], [150.8, -22.5], [149.3, -21], [146.3, -18.9], [145.3, -15], [143.5, -14], [142.5, -10.7], [141.6, -12.8], [141.5, -17], [139.5, -17.5], [136.8, -15.7], [136.8, -12.2], [133, -11.3], [130.3, -12.4], [129.5, -14.9], [127, -13.8], [125, -15], [122.2, -17.3], [121, -19.5], [118, -20.4], [114.5, -21.8]],
  [[144.6, -40.7], [148.3, -40.9], [148, -43.2], [146, -43.6]],
  [[172.7, -34.4], [174.7, -36.8], [178.5, -37.7], [177, -39.5], [175.2, -41.6], [174.6, -39.6], [173.8, -39.2], [174.5, -37.5]],
  [[172.7, -40.5], [174.3, -41.7], [173, -43.8], [171.2, -44.5], [169, -46.6], [166.5, -46], [168, -44], [170.6, -42.7]],
  [[-180, -90], [-180, -78], [-160, -77], [-150, -76], [-140, -75], [-120, -73.5], [-100, -73], [-80, -73], [-75, -71], [-68, -67], [-62, -64], [-57, -63.3], [-58, -65], [-62, -68], [-62, -72], [-60, -75], [-45, -78], [-35, -77.5], [-25, -74], [-15, -72], [0, -70], [15, -70], [30, -69.5], [40, -68.5], [55, -66.5], [70, -67.5], [80, -67], [90, -66.5], [110, -66.3], [120, -66.5], [135, -66.2], [150, -68], [165, -70.5], [170, -72], [168, -77], [180, -78], [180, -90]],
  [[11, 78.5], [16, 80], [27, 80.2], [23, 77.2], [16, 76.6]],
  [[52, 71.5], [57, 70.6], [62, 74], [69, 76.9], [60, 76.5], [55, 74]],
  [[-80, 73.5], [-68, 70], [-62, 67], [-65, 63], [-72, 62.5], [-78, 64.5], [-73, 68], [-80, 70]],
  [[-90, 76.5], [-75, 78.5], [-62, 82], [-75, 83], [-92, 81]],
  [[-125, 72], [-115, 73.5], [-102, 73], [-100, 69], [-110, 68.5], [-120, 71]],
  [[-85, 21.9], [-80, 23.2], [-74.2, 20.2], [-77.5, 19.9], [-80.5, 21.5]],
  [[-74.4, 19.8], [-70, 19.8], [-68.4, 18.5], [-71.5, 17.8], [-74.4, 18.4]],
  [[142, 46], [143.5, 49], [143, 54.3], [142.2, 53.5]],
];
/** All rings (land and the two inland seas, filled even-odd). */
export const LAND_RINGS = [NAM, GRL, SAM, AFR, MDG, EUR, BLACK_SEA, CASPIAN, ...ISLANDS];

const MR = 4;                     // mask cells per degree
const MW = 360 * MR, MH = 180 * MR;
const MASK = (() => {
  const m = new Uint8Array(MW * MH);
  for (let gy = 0; gy < MH; gy++) {
    const lat = 90 - (gy + 0.5) / MR;
    const xs = [];
    for (const ring of LAND_RINGS) {
      for (let i = 0, n = ring.length; i < n; i++) {
        const a = ring[i], b = ring[(i + 1) % n];
        if ((a[1] > lat) !== (b[1] > lat)) xs.push(a[0] + ((lat - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const x0 = Math.max(0, Math.ceil((xs[k] + 180) * MR - 0.5)), x1 = Math.min(MW - 1, Math.floor((xs[k + 1] + 180) * MR - 0.5));
      for (let gx = x0; gx <= x1; gx++) m[gy * MW + gx] ^= 1;
    }
  }
  return m;
})();
/** 1 on land, 0 at sea (lon, lat in degrees). */
export function isLand(lon, lat) {
  let gx = floor((lon + 180) * MR), gy = floor((90 - lat) * MR);
  gx = ((gx % MW) + MW) % MW; gy = gy < 0 ? 0 : gy >= MH ? MH - 1 : gy;
  return MASK[gy * MW + gx];
}

// city light hubs: lon, lat, weight, spread (deg)
const HUBS = [[-74, 40.7, 1.1, 3.5], [-77, 39, 0.7, 2.5], [-87.6, 41.9, 0.8, 3], [-118.2, 34, 1.1, 2.2], [-122.3, 37.7, 0.7, 1.4], [-96.5, 31, 0.6, 4], [-81.5, 28, 0.6, 2.5], [-84.4, 33.7, 0.5, 2.5], [-99.1, 19.4, 0.9, 2.5], [-79.4, 43.7, 0.5, 2],
  [3, 49.5, 1, 7], [-1, 52.5, 0.8, 2.5], [12, 43.5, 0.6, 3], [37.6, 55.8, 0.7, 3], [21, 52.2, 0.4, 3], [-3.7, 40.4, 0.5, 3], [29, 41, 0.6, 2], [31.2, 29, 0.9, 1.6],
  [5, 7, 0.5, 4], [28, -26, 0.5, 3], [47, 29, 0.5, 4], [55.3, 25.2, 0.5, 1.5], [78, 24, 1, 7], [88.4, 22.6, 0.6, 2], [116, 33, 1, 6], [121.5, 31.2, 0.8, 2], [113.3, 23.1, 0.8, 2],
  [138.5, 36, 0.9, 2.5], [127, 37.3, 0.8, 1.5], [103, 13, 0.5, 4], [110, -7, 0.7, 3], [-46.6, -23.5, 0.9, 3.5], [-58.4, -34.6, 0.6, 2], [-74, 4.6, 0.4, 2.5], [-77, -12, 0.4, 2], [151, -33.8, 0.5, 2], [145, -37.8, 0.4, 1.5]];
function cityDensity(lon, lat) {
  let s = 0.04;
  for (const [hx, hy, w, sp] of HUBS) {
    let dl = abs(lon - hx); if (dl > 180) dl = 360 - dl;
    const d2 = (dl * cos(lat * DEG)) ** 2 + (lat - hy) ** 2;
    if (d2 < sp * sp * 9) s += w * exp(-d2 / (sp * sp));
  }
  return min(1.2, s);
}

/** World point of (lon, lat) at altitude alt above a globe of radius R centred at `center`, turned by `spin`. */
export function lonLatToWorld(lon, lat, { R = 6371, alt = 0, center = [0, 0, 0], spin = 0 } = {}) {
  const la = lat * DEG, lo = lon * DEG + spin, r = R + alt;
  return [center[0] + r * cos(la) * sin(lo), center[1] + r * sin(la), center[2] + r * cos(la) * cos(lo)];
}

/** Distance along a ray (origin o, unit dir d) to the sphere (c, R), or -1 when it misses (or the sphere is behind). */
export function earthHit(o, d, { R = 6371, center = [0, 0, 0] } = {}) {
  const ox = o[0] - center[0], oy = o[1] - center[1], oz = o[2] - center[2];
  const b = ox * d[0] + oy * d[1] + oz * d[2];
  const c = ox * ox + oy * oy + oz * oz - R * R;
  const disc = b * b - c;
  if (disc < 0) return -1;
  const t = -b - sqrt(disc);
  return t > 0 ? t : -1;
}
/** Is the world point p hidden behind the globe from the eye? */
export function behindEarth(eye, p, opts = {}) {
  const d = [p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]];
  const L = sqrt(dot(d, d)); const u = [d[0] / L, d[1] / L, d[2] / L];
  const t = earthHit(eye, u, opts);
  return t > 0 && t < L;
}

// pixel-art steps for the sunrise band on the limb, from the ground up (fraction of the atmosphere's height, colour)
const LIMB_BANDS = [[0.1, [0.75, 0.16, 0.08]], [0.2, [1.0, 0.42, 0.12]], [0.3, [1.0, 0.72, 0.25]], [0.4, [1.0, 0.93, 0.62]], [0.52, [0.75, 0.9, 1.0]], [0.68, [0.3, 0.55, 1.0]], [0.85, [0.12, 0.25, 0.7]], [1.0, [0.05, 0.08, 0.3]]];

/**
 * The Earth as a render3d sky: eye (camera position, world), R, center, sunDir (unit, towards the Sun), spin (rad), t (s: clouds drift),
 * atmo (atmosphere height as a fraction of R, exaggerated for the eye; 0.025 default), sunSize (rad, the Sun's drawn radius),
 * clouds 0-1, lights 0-1 (city lights), warm 0-1 (the band of sunrise light on the ground), nightLift 0-1 (moonlit night side so it is
 * never flat black), sunrise 0-1 (strength of the rainbow band on the limb), stars (starSky options), exposure (multiplies the day side).
 */
export function earthSky({ eye, R = 6371, center = [0, 0, 0], sunDir = [-1, 0, 0], spin = 0, t = 0, atmo = 0.025, sunSize = 0.03, clouds = 1, lights = 1, warm = 1, nightLift = 0.25, sunrise = 1, stars = {}, exposure = 1, seed = 11, pxAngle = 0.002, detail = 0, glint = 1, skyGlow = 0, glowColor = [1.0, 0.72, 0.42] } = {}) {
  const sd = nrm(sunDir);
  const space = starSky({ pxAngle, seed: 5, density: 0.01, base: [0.03, 0.025, 0.035], dust: [0.06, 0.05, 0.07], dustAmount: 0.4, t, ...stars });
  const H = R * atmo, RA = R + H;
  const ox = eye[0] - center[0], oy = eye[1] - center[1], oz = eye[2] - center[2];
  const cs = cos(-spin), sn = sin(-spin);
  const sunCosR = cos(sunSize), sunGlowR = cos(sunSize * 6);
  return (dx, dy, dz, X, Y) => {
    const b = ox * dx + oy * dy + oz * dz;
    const c0 = ox * ox + oy * oy + oz * oz;
    const disc = b * b - (c0 - R * R);
    if (disc >= 0 && -b - sqrt(disc) > 0) {
      // ---- the ground
      const tt = -b - sqrt(disc);
      const nx = (ox + dx * tt) / R, ny = (oy + dy * tt) / R, nz = (oz + dz * tt) / R;
      const qx = nx * cs + nz * sn, qz = -nx * sn + nz * cs, qy = ny;         // Earth-fixed
      const lat = asin(max(-1, min(1, qy))) / DEG, lon = atan2(qx, qz) / DEG;
      const sunCos = nx * sd[0] + ny * sd[1] + nz * sd[2];
      // coast detail: wobble the lookup
      const wob = 0.6 * (fbm3(qx * 18, qy * 18, qz * 18, seed, 3) - 0.5);
      const land = isLand(lon + wob, lat + wob * 0.8);
      const n1 = fbm3(qx * 7, qy * 7, qz * 7, seed + 3, 4);
      let col;
      if (land) {
        const alat = abs(lat);
        const dry = smoothstep(10, 18, alat) * (1 - smoothstep(30, 38, alat)) * smoothstep(0.35, 0.6, n1 + (lon > -20 && lon < 60 && lat > 0 ? 0.25 : 0) + (lon > 115 && lon < 145 && lat < 0 ? 0.25 : 0));
        col = mixCol([0.2, 0.4, 0.16], [0.13, 0.27, 0.12], smoothstep(0.4, 0.7, n1));
        if (alat > 50) col = mixCol(col, [0.22, 0.3, 0.2], 0.6);
        col = mixCol(col, [0.82, 0.64, 0.38], dry);
        if (alat > 66 || (lon < -15 && lon > -75 && lat > 60)) col = mixCol(col, [0.93, 0.95, 0.98], smoothstep(64, 72, alat) + (lat > 60 && lon < -20 && lon > -75 ? 0.9 : 0));
      } else {
        const shallow = isLand(lon + 0.6, lat) || isLand(lon - 0.6, lat) || isLand(lon, lat + 0.6) || isLand(lon, lat - 0.6);
        col = mixCol([0.04, 0.13, 0.42], [0.02, 0.08, 0.3], n1);
        if (shallow) col = mixCol(col, [0.08, 0.32, 0.55], 0.35);
        if (abs(lat) > 72) col = mixCol(col, [0.86, 0.9, 0.96], 0.7);
      }
      // clouds
      let cl = 0;
      if (clouds > 0) {
        const sw = fbm3(qx * 2.2 + t * 0.004, qy * 3.5, qz * 2.2, seed + 7, 3);
        const cn = fbm3(qx * 6 + sw * 2.2, qy * 9 + sw * 1.5, qz * 6 - t * 0.003, seed + 9, 4);
        let cv = cn + 0.08 * cos(lat * DEG * 6);
        if (detail > 0) cv += detail * 0.12 * (fbm3(qx * 220, qy * 220, qz * 220, seed + 13, 3) - 0.5);
        cl = clamp01((cv - 0.5) / 0.18);
        cl = clouds * min(1, floor(cl * 3 + BAYER4[((Y | 0) & 3) * 4 + ((X | 0) & 3)] / 16) / 3);
        col = mixCol(col, [0.95, 0.96, 1.0], cl);
      }
      // light: day, the warm band, night
      if (detail > 0) { const dn = fbm3(qx * 160, qy * 160, qz * 160, seed + 17, 3); col = mixCol(col, land ? [col[0] * 0.7, col[1] * 0.75, col[2] * 0.7] : [col[0] * 0.8, col[1] * 0.9, col[2] * 1.05], detail * smoothstep(0.45, 0.7, dn)); }
      const day = smoothstep(-0.03, 0.16, sunCos);
      const warmK = warm * exp(-(((sunCos - 0.02) / 0.05) ** 2));
      let r = col[0] * (0.08 + 1.05 * day) * exposure, g = col[1] * (0.08 + 1.0 * day) * exposure, bl = col[2] * (0.1 + 0.95 * day) * exposure;
      // the sunrise light on the ground: orange then pink, strongest on clouds
      r += warmK * (0.22 + 0.6 * cl); g += warmK * (0.08 + 0.26 * cl); bl += warmK * (0.02 + 0.08 * cl);
      // night: moonlit blue-grey and city lights
      const night = 1 - smoothstep(-0.12, 0.02, sunCos);
      if (night > 0) {
        r += night * nightLift * (col[0] * 0.25 + cl * 0.1); g += night * nightLift * (col[1] * 0.3 + cl * 0.13); bl += night * nightLift * (col[2] * 0.4 + 0.06 + cl * 0.2);
        if (land && lights > 0 && cl < 0.6) {
          const dens = cityDensity(lon, lat);
          const cellU = R * DEG / 6, foot = tt * pxAngle;
          let k = 0;
          if (foot > cellU * 0.6) {
            // a pixel covers several towns: their average glow, with a little grain
            k = dens > 0.12 ? lights * night * (1 - cl) * dens * (0.3 + 0.35 * hash3(X | 0, Y | 0, 5, seed)) : 0;
          } else {
            const fx = (lon + 180) * 6, fy = (lat + 90) * 6, gx = floor(fx), gy = floor(fy);
            const hh = hash3(gx, gy, 3, seed + 1);
            if (hh < dens * 0.55) {
              const ux = (fx - gx - 0.2 - 0.6 * hash3(gx, gy, 6, seed)) * cellU * cos(lat * DEG), uy = (fy - gy - 0.2 - 0.6 * hash3(gx, gy, 7, seed)) * cellU;
              const rr = max(foot * 0.8, cellU * 0.12);
              if (ux * ux + uy * uy < rr * rr) k = lights * night * (1 - cl) * (0.6 + 0.7 * hash3(gx, gy, 4, seed + 2));
            }
          }
          if (k > 0) { r += 1.0 * k; g += 0.66 * k; bl += 0.26 * k; }
        }
      }
      // ocean glint
      if (!land && day > 0) {
        const vx = -dx, vy = -dy, vz = -dz;
        const hx = sd[0] + vx, hy = sd[1] + vy, hz = sd[2] + vz; const hl = sqrt(hx * hx + hy * hy + hz * hz) || 1;
        const ndh = (nx * hx + ny * hy + nz * hz) / hl;
        const gl = glint * max(0, ndh) ** 900 * (1 - cl) * day;
        r += gl * 0.8; g += gl * 0.75; bl += gl * 0.6;
      }
      // haze at grazing angles (the edge of the globe)
      const graze = 1 - abs(nx * dx + ny * dy + nz * dz);
      const hz = graze ** 4 * (0.25 + 0.75 * day);
      r = r + (0.35 - r) * hz * 0.6; g = g + (0.6 - g) * hz * 0.6; bl = bl + (1.0 - bl) * hz * 0.7;
      return [r, g, bl];
    }
    // ---- the sky: atmosphere on the limb, then space and the Sun
    let base = space(dx, dy, dz, X, Y);
    const sc = dx * sd[0] + dy * sd[1] + dz * sd[2];
    if (skyGlow > 0 && sc > 0) { const k = skyGlow * sc ** 3; base = [base[0] + glowColor[0] * k, base[1] + glowColor[1] * k, base[2] + glowColor[2] * k]; }
    // the Sun is hidden when the ray hits the Earth (handled above); its disc and glow
    if (sc > sunGlowR) {
      const g = smoothstep(sunGlowR, 1, sc);
      base = [base[0] + 0.5 * g * g, base[1] + 0.42 * g * g, base[2] + 0.3 * g * g];
    }
    if (sc > sunCosR) return [1.7, 1.55, 1.25];
    if (b < 0) {
      const dmin2 = c0 - b * b;
      if (dmin2 < RA * RA) {
        const dmin = sqrt(dmin2), h = (dmin - R) / H;       // 0 at the ground, 1 at the top
        const mx = (ox - dx * b) / dmin, my = (oy - dy * b) / dmin, mz = (oz - dz * b) / dmin;   // normal under the closest point
        const mc = mx * sd[0] + my * sd[1] + mz * sd[2];
        const dayK = smoothstep(-0.08, 0.25, mc);
        const fall = (1 - h) ** 1.5;
        // blue day limb
        let r = base[0], g = base[1], bl = base[2];
        const blue = dayK * fall;
        r += blue * 0.22; g += blue * 0.48; bl += blue * 1.0;
        // the sunrise band: near the line between day and night, strongest towards the Sun
        const toward = clamp01(0.5 + 0.5 * sc);
        const sr = sunrise * exp(-((mc / 0.16) ** 2)) * (0.12 + 0.88 * exp(-(1 - sc) / 0.07)) * (0.6 + 0.4 * toward);
        if (sr > 0.02) {
          let bc = LIMB_BANDS[LIMB_BANDS.length - 1][1];
          for (const [lim, cc] of LIMB_BANDS) { if (h <= lim) { bc = cc; break; } }
          const k = sr * (1 - h * 0.6);
          r = r * (1 - k) + bc[0] * k * 1.25; g = g * (1 - k) + bc[1] * k * 1.25; bl = bl * (1 - k) + bc[2] * k * 1.25;
        }
        // night airglow: a thin faint green line
        const nightK = 1 - smoothstep(-0.2, 0.0, mc);
        if (nightK > 0 && h > 0.55 && h < 0.7) { g += 0.12 * nightK; r += 0.03 * nightK; bl += 0.04 * nightK; }
        return [r, g, bl];
      }
    }
    return base;
  };
}

/**
 * A pixel-art starburst where the Sun shows: a hot core, four long rays and four short ones, dimmed by how much of the Sun's disc the
 * limb covers (rays sampled against the globe). Draw after render3d (and before bloom). strength 0-1+, len (px).
 */
export function sunGlare(fb, camera, sunDir, { eye = camera.pos, R = 6371, center = [0, 0, 0], strength = 1, len = 60, sunSize = 0.03, color = [1, 0.9, 0.7], rot = 0.3 } = {}) {
  const sd = nrm(sunDir);
  const C = makeCamera(camera, fb.w, fb.h);
  const z = sd[0] * C.fx + sd[1] * C.fy + sd[2] * C.fz;
  if (z <= 0.05) return 0;
  const x = sd[0] * C.rx + sd[1] * C.ry + sd[2] * C.rz, y = sd[0] * C.ux + sd[1] * C.uy + sd[2] * C.uz;
  const f = fb.h / 2 / C.tanH;
  const px = fb.w / 2 + (x / z) * f, py = fb.h / 2 - (y / z) * f;
  // visible fraction of the disc (5 x 5 samples)
  let vis = 0, n = 0;
  const e1 = nrm([C.rx, C.ry, C.rz]), e2 = nrm([C.ux, C.uy, C.uz]);
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
    if (i * i + j * j > 5) continue;
    const d = nrm([sd[0] + (e1[0] * i + e2[0] * j) * sunSize * 0.5, sd[1] + (e1[1] * i + e2[1] * j) * sunSize * 0.5, sd[2] + (e1[2] * i + e2[2] * j) * sunSize * 0.5]);
    n++; if (earthHit(eye, d, { R, center }) < 0) vis++;
  }
  const v = vis / n;
  if (v <= 0) return 0;
  // a thin sliver of Sun over the limb flares hardest (the moment of sunrise)
  const k = strength * (v < 1 ? 0.6 + 1.2 * v : 1);
  const W = fb.w, Hh = fb.h, data = fb.data;
  const add = (X, Y, a) => {
    X = floor(X); Y = floor(Y);
    if (X < 0 || Y < 0 || X >= W || Y >= Hh || a <= 0.01) return;
    const i = Y * W + X, p = data[i];
    const r = min(255, (p & 255) + 255 * color[0] * a), g = min(255, ((p >>> 8) & 255) + 255 * color[1] * a), b = min(255, ((p >>> 16) & 255) + 255 * color[2] * a);
    data[i] = (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
  };
  const rays = [[len, 0], [len * 0.45, PI / 4]];
  for (const [L, off] of rays) {
    for (let q = 0; q < 4; q++) {
      const a = rot + off + q * PI / 2, ca = cos(a), sa = sin(a);
      for (let s = 2; s < L * k; s++) {
        const fade = (1 - s / (L * k)) ** 1.6;
        add(px + ca * s, py + sa * s, fade * 0.9 * min(1, k));
      }
    }
  }
  const core = 3 + 4 * k;
  for (let j = -core; j <= core; j++) for (let i = -core; i <= core; i++) {
    const d = sqrt(i * i + j * j) / core;
    if (d <= 1) add(px + i, py + j, (1 - d) ** 1.5 * 1.2 * k);
  }
  return v;
}

export const meta = [
  { id: "sdf-earth.earthSky", tags: ["space", "earth", "planet", "orbit", "sky", "sunrise", "sdf"], params: { eye: "camera position", R: "units", sunDir: "unit", spin: "rad", atmo: "fraction of R", sunrise: "0-1", lights: "0-1", skyGlow: "0-1 (warm sky towards the Sun)" }, note: "the Earth from space as a render3d sky: continents, oceans, clouds, a warm band at the line between day and night, city lights, a layered limb with a sunrise band, stars and the Sun" },
  { id: "sdf-earth.sunGlare", tags: ["space", "sun", "fx", "flare"], params: { strength: "0-1+", len: "px" }, note: "pixel starburst where the Sun shows, flaring hardest as a sliver clears the limb" },
  { id: "sdf-earth.lonLatToWorld", tags: ["space", "earth", "map"], params: { lon: "deg", lat: "deg", alt: "units" }, note: "world point of a place on the turned globe" },
  { id: "sdf-earth.behindEarth", tags: ["space", "earth"], params: {}, note: "occlusion test for objects passing behind the globe" },
];
