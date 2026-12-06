// Palette with named roles. One dominant hue: amber/gold (golden silk spider at dawn).
import { hex } from './core.js';

export const ROLE = {
  ink: hex('#24140d'),
  warmDark: hex('#2a1910'),
  paper: hex('#fff3dc'),
  sky: [hex('#2e1a0e'), hex('#5a3216'), hex('#9a5a22'), hex('#e09a44'), hex('#ffe0a0')],
  fog: hex('#c88a44'),
  silk: hex('#e6d2a2'),
  silkHot: hex('#fff6dc'),
  glue: hex('#ffd970'),
};

const M = [];
const IDX = {};
function mat(name, d, m, l, opt = {}) {
  IDX[name] = M.length;
  M.push({
    name, ramp: [hex(d), hex(m), hex(l)],
    spec: opt.spec ? hex(opt.spec) : null, shin: opt.shin || 40, specT: opt.specT ?? 0.55,
    rim: hex(opt.rim || '#ffd890'), rimAmt: opt.rimAmt ?? 1,
    emit: opt.emit || 0, wrap: opt.wrap || 0, pattern: null,
  });
  return M.length - 1;
}

// hero: abdomen
mat('abdomen', '#6e4c10', '#c08c1c', '#f2cc52', { spec: '#fff2c4', shin: 30, specT: 0.6 });
mat('abdomenSpot', '#a89a74', '#e2d8b6', '#fff8e0', { spec: '#ffffff', shin: 30 });
mat('abdomenDark', '#4a3010', '#7a5418', '#a8782a', { spec: '#fff2c4', shin: 30 });
mat('carapace', '#4a3e34', '#8e8274', '#d8cebc', { spec: '#fff8ea', shin: 24, specT: 0.5 });
mat('eye', '#0e0806', '#1c120c', '#3a2a20', { spec: '#ffffff', shin: 60, specT: 0.3 });
mat('leg', '#3a2212', '#6c401e', '#a8662a', { spec: '#ffe2a8', shin: 30, specT: 0.65 });
mat('legBand', '#7e4c14', '#cc8626', '#f2b848', { spec: '#fff0c0', shin: 30, specT: 0.65 });
mat('tuft', '#1c100a', '#33211a', '#523a28', {});
mat('fang', '#2a1a10', '#5a3418', '#8a5a2c', { spec: '#ffffff', shin: 50 });
// fly
mat('flyBody', '#262220', '#4e4640', '#857a6e', { spec: '#f0eadc', shin: 40, specT: 0.6 });
mat('flyStripe', '#151110', '#2a2420', '#463e36', {});
mat('flyEye', '#3e100a', '#8a2816', '#d0583a', { spec: '#ffffff', shin: 70, specT: 0.4 });
mat('wing', '#7a7062', '#bcb09c', '#eee2cc', { spec: '#ffffff', shin: 80, specT: 0.4, rimAmt: 1.5 });
// environment
mat('twig', '#33200f', '#61401f', '#94663a', { spec: null });
mat('moss', '#3a3412', '#6a5e22', '#9a8a3a', {});
// macro
mat('glue', '#8a5e14', '#dcae42', '#ffeaa8', { spec: '#ffffff', shin: 90, specT: 0.35, rimAmt: 1.6, wrap: 0.35 });
mat('glueGlow', '#d89a34', '#ffd470', '#fff2c8', { spec: '#ffffff', shin: 90, specT: 0.35, rimAmt: 1.6, wrap: 0.6, emit: 0.15 });
mat('sheen', '#c89040', '#ffe08a', '#fffbe8', { spec: '#ffffff', shin: 20, specT: 0.4, emit: 0.25, wrap: 0.5 });
mat('thread', '#9a8058', '#d8c294', '#fff0cc', { spec: '#ffffff', shin: 60 });
mat('skin', '#43260f', '#7a4a20', '#b87a3a', { spec: '#ffe6b0', shin: 26, specT: 0.6 });
mat('hair', '#4a2c14', '#8a5a2c', '#d09a58', { spec: '#ffe8b8', shin: 40, specT: 0.6 });
mat('hairTip', '#7a5428', '#c8964e', '#f4d090', { spec: '#fff2d0', shin: 40, specT: 0.6 });
mat('claw', '#1e120a', '#3e2614', '#704a28', { spec: '#fff4e0', shin: 60, specT: 0.45 });
mat('skinWashed', '#2c2420', '#4a3e36', '#6a5c50', {});
mat('hairWashed', '#2e2620', '#50443a', '#766656', {});
mat('glueSmear', '#a87420', '#f0b440', '#ffe49a', { spec: '#ffffff', shin: 30, specT: 0.5, emit: 0.1 });

export const MATS = M;
export const MI = IDX;
export function setPattern(name, fn) { M[IDX[name]].pattern = fn; }
