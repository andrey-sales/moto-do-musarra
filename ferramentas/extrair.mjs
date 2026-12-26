import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { meshes } from './mesh.mjs';
const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const blend = process.argv[2] ?? path.join(raiz, '..', 'Moto do Musarra 2', 'untitled5.blend');
const niveis = { Banco: 2, Farol: 2, Tanque: 3, Moto1: 1, Moto2: 1 };
const E = 0.2, saida = {};
for (const [nome, nivel] of Object.entries(niveis)) {
  const m = meshes(blend, nivel).find(p => p.name === nome);
  const xs = m.v.map(p => p[0]), cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const r = n => Math.round(n * 1e4) / 1e4;
  saida[nome] = {
    p: m.v.flatMap(p => [r((p[0] - cx) * E), r((p[2] + 1.65) * E + 0.42), r(-p[1] * E)]),
    i: m.f.flatMap(f => f.slice(2).flatMap((_, k) => [f[0], f[k + 1], f[k + 2]])),
  };
  console.log(nome, m.v.length, 'vértices');
}
fs.writeFileSync(path.join(raiz, 'src', 'pecas-originais.json'), JSON.stringify(saida));
