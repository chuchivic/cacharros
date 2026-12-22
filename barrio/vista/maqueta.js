// Monta la escena completa a partir de la ciudad simulada
import * as THREE from '../lib/three.module.min.js';
import { Geo } from './geo.js';
import { material, U } from './material.js';
import { relieve, terreno } from './terreno.js';
import { edificios } from './edificios.js';
import { mobiliario, arboles } from './mobiliario.js';
import { rotulos } from './rotulos.js';
import { Vivos } from './vivos.js';
import { Ambiente } from './ambiente.js';
import { Abre } from './interior.js';

let mats;
export class Maqueta {
  constructor(B, renderer) {
    this.B = B; const C = B.C, esc = this.escena = new THREE.Scene(); mats ??= { ESTATICO: material('ESTATICO'), OBJETO: material('OBJETO'), GENTE: material('GENTE'), ROTULO: material('ROTULO') }; this.mats = mats;
    const H = this.H = relieve(C), V = this.V = { ocupa: [], focos: [] }, L = C.limites, N = 5, tro = new Map(), geoDe = (x, z) => { const k = Math.floor((x - L.x0) / (L.x1 - L.x0) * N) + '·' + Math.floor((z - L.z0) / (L.z1 - L.z0) * N); let g = tro.get(k); if (!g) tro.set(k, g = new Geo()); return g; };
    V.pasoSeto = (x, z) => C.grafo.x.some((gx, i) => Math.abs(gx - x) < 2.2 && Math.abs(C.grafo.z[i] - z) < 2.2 && C.grafo.ady[i].some(e => { const ax = gx, az = C.grafo.z[i], bx = C.grafo.x[e.a], bz = C.grafo.z[e.a], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + dx * t - x, az + dz * t - z) < .5; }));
    const plano = new Geo(); terreno(C, H, geoDe, plano); const aficion = h => B.hogares[h].gente.some(i => B.gente[i].aficiones.includes('plantas')); edificios(C, H, geoDe, V, aficion); mobiliario(C, H, geoDe, V);
    this.tris = 0; const pon = g => { if (!g.nv) return; const m = new THREE.Mesh(g.geometria(), mats.ESTATICO); this.tris += g.tris; m.castShadow = m.receiveShadow = true; m.customDepthMaterial = mats.ESTATICO.prof; m.geometry.computeBoundingSphere(); m.geometry.boundingSphere.radius += 5; m.matrixAutoUpdate = false; esc.add(m); }; pon(plano); for (const g of tro.values()) pon(g);
    esc.add(arboles(C, H, mats.OBJETO, V)); esc.add(rotulos(V, H, C, mats.ROTULO, B.semilla));
    this.abre = new Abre(B, V, esc, mats.ESTATICO); this.amb = new Ambiente(B, H, V, esc, mats, renderer); this.abre.amb = this.amb; this.vivos = new Vivos(B, H, V, mats, esc);
  }
  libera() { this.escena.traverse(o => { if (o.geometry) o.geometry.dispose(); }); this.amb.rtL.dispose(); this.amb.tS.dispose(); U.uMapa.value?.dispose(); this.abre.t.dispose(); this.amb.sol.shadow.map?.dispose(); }
}
