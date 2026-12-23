import { describe, expect, it } from 'vitest';
import {
  STATUS_RULE, bestStart, causalChain, contributions, dropDownwardLinks, findNode, flatten, gapOf, insertNode, leafImpact, nextId, plannedOf, possibleEffects,
  progressOf, removeNode, shareOf, statusOf, totalOf, updateNode,
} from './objectives';
import { seedObjectives } from '../data/seed';

const leaf = (id, progress, extra = {}) => ({
  id, progress, weight: 1, include: true, start: '2026-01-01', due: '2026-12-31', children: [], ...extra,
});
const parent = (id, children, extra = {}) => ({ ...leaf(id, 0, extra), children });

describe('regla de avance', () => {
  it('pondera por peso', () => {
    expect(progressOf(parent('1', [leaf('1.1', 100, { weight: 3 }), leaf('1.2', 0)]))).toBe(75);
  });
  it('deja fuera lo que no está incluido y lo que pesa cero', () => {
    const node = parent('1', [leaf('1.1', 40), leaf('1.2', 100, { include: false }), leaf('1.3', 100, { weight: 0 })]);
    expect(progressOf(node)).toBe(40);
  });
  it('devuelve null cuando nada cuenta, y ese padre no arrastra el total', () => {
    const empty = parent('1', [leaf('1.1', 90, { include: false })]);
    expect(progressOf(empty)).toBeNull();
    expect(totalOf([empty, leaf('2', 50)])).toBe(50);
  });
  it('no redondea en los niveles intermedios', () => {
    const deep = parent('1', [parent('1.1', [leaf('a', 1), leaf('b', 0), leaf('c', 0)]), leaf('1.2', 0)]);
    expect(progressOf(deep)).toBeCloseTo(1 / 6, 10);
  });
  it('los aportes suman el avance del padre', () => {
    for (const root of seedObjectives()) {
      const sum = contributions(root.children).reduce((s, c) => s + c.points, 0);
      expect(sum).toBeCloseTo(progressOf(root), 8);
    }
  });
});

describe('impacto en el total', () => {
  it('los pesos de las hojas suman 1 y reproducen el total', () => {
    const roots = seedObjectives();
    const leaves = leafImpact(roots, '2026-09-30');
    expect(leaves.reduce((s, l) => s + l.weight, 0)).toBeCloseTo(1, 10);
    expect(leaves.reduce((s, l) => s + l.weight * l.node.progress, 0)).toBeCloseTo(totalOf(roots), 8);
    expect(leaves.every((l) => l.lost >= 0)).toBe(true);
  });
});

describe('peso en el total', () => {
  it('multiplica la parte de cada nivel', () => {
    const roots = seedObjectives();
    expect(shareOf(roots, '5')).toEqual({ ofParent: 12, ofTotal: 12 });
    const { ofParent, ofTotal } = shareOf(roots, '5.2');
    expect([ofParent, ofTotal]).toEqual([45, expect.closeTo(5.4, 8)]);
  });
  it('coincide con el peso que usa la lista de prioridades', () => {
    const roots = seedObjectives();
    for (const { node, weight } of leafImpact(roots, '2026-09-30')) expect(shareOf(roots, node.id).ofTotal).toBeCloseTo(weight * 100, 8);
  });
  it('es null si no cuenta en algún nivel o si no existe', () => {
    const roots = [parent('1', [leaf('1.1', 50), leaf('1.2', 50, { weight: 0 })]), parent('2', [leaf('2.1', 50)], { include: false })];
    expect(shareOf(roots, '1.1')).toEqual({ ofParent: 100, ofTotal: 100 });
    expect([shareOf(roots, '1.2'), shareOf(roots, '2.1'), shareOf(roots, '9')]).toEqual([null, null, null]);
  });
});

describe('por dónde empezar', () => {
  it('elige lo atrasado antes que lo que está en riesgo', () => {
    const at = (id, progress, drives) => leaf(id, progress, { start: '2026-01-01', due: '2026-01-11', drives });
    const cut = '2026-01-06';
    expect(bestStart([at('1', 45), at('2', 35, ['1', '3']), at('3', 20, ['1'])], cut)).toMatchObject({ node: { id: '3' }, status: { id: 'atrasado' } });
    expect(bestStart([at('1', 45), at('2', 35, ['1'])], cut).node.id).toBe('2');
  });
  it('no propone nada si todos van bien', () => {
    expect(bestStart([leaf('1', 100, { drives: ['2'] }), leaf('2', 100)], '2026-09-30')).toBeNull();
  });
});

describe('plan y estado', () => {
  it('mide cuánto falta para ir como pedía el plan', () => {
    const node = leaf('1', 20, { start: '2026-01-01', due: '2026-01-11' });
    expect(gapOf(node, '2026-01-06')).toBe(30);
    expect(gapOf({ ...node, progress: 80 }, '2026-01-06')).toBe(-30);
    expect(gapOf(parent('2', [leaf('2.1', 90, { include: false })]), '2026-01-06')).toBe(0);
  });
  it('la regla que se lee dice los mismos límites', () => {
    expect(STATUS_RULE).toBe('En ruta, hasta 10 puntos bajo el plan. En riesgo, hasta 25. Atrasado, más de 25 o con el cierre vencido.');
  });
  it('avanza en línea recta entre las fechas', () => {
    const node = leaf('1', 0, { start: '2026-01-01', due: '2026-01-11' });
    expect(plannedOf(node, '2025-12-01')).toBe(0);
    expect(plannedOf(node, '2026-01-06')).toBe(50);
    expect(plannedOf(node, '2026-03-01')).toBe(100);
  });
  it('clasifica según la distancia al plan', () => {
    const at = (progress) => statusOf(leaf('1', progress, { start: '2026-01-01', due: '2026-01-11' }), '2026-01-06').id;
    expect([at(100), at(45), at(35), at(20)]).toEqual(['cumplido', 'ruta', 'riesgo', 'atrasado']);
  });
  it('marca atrasado lo vencido aunque falte poco', () => {
    expect(statusOf(leaf('1', 98, { due: '2026-02-01' }), '2026-03-01').id).toBe('atrasado');
  });
});

describe('edición del árbol', () => {
  const tree = [parent('1', [leaf('1.1', 10), leaf('1.2', 20)]), leaf('2', 30)];
  it('actualiza sin tocar el original', () => {
    const next = updateNode(tree, '1.2', { progress: 90 });
    expect(findNode(next, '1.2').node.progress).toBe(90);
    expect(findNode(tree, '1.2').node.progress).toBe(20);
  });
  it('eliminar y volver a insertar deja el árbol igual', () => {
    const { nodes, removed } = removeNode(tree, '1.1');
    expect(findNode(nodes, '1.1')).toBeNull();
    expect(insertNode(nodes, removed.parentId, removed.node, removed.index)).toEqual(tree);
  });
  it('no reutiliza códigos borrados', () => {
    expect(nextId(tree)).toBe('3');
    expect(nextId(tree[0].children, '1')).toBe('1.3');
    expect(nextId([leaf('1.1', 0)], '1', ['1.4'])).toBe('1.5');
  });
});

describe('causa y efecto', () => {
  it('recorre la cadena completa en ambos sentidos', () => {
    const roots = [{ id: 'a' }, { id: 'b', drives: ['a'] }, { id: 'c', drives: ['b', 'x'] }, { id: 'd' }];
    expect([...causalChain(roots, 'b').effects]).toEqual(['a']);
    expect([...causalChain(roots, 'b').causes]).toEqual(['c']);
    expect([...causalChain(roots, 'c').effects]).toEqual(['b', 'a']);
  });
});

describe('datos de demostración', () => {
  it('no repite códigos y cada causa apunta a un objetivo que existe', () => {
    const roots = seedObjectives();
    const ids = flatten(roots).map((r) => r.node.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const r of roots) for (const d of r.drives) expect(ids).toContain(d);
  });
});

describe('relaciones posibles', () => {
  const roots = seedObjectives();
  const ids = (list) => list.map((o) => o.id);
  it('incluye las relaciones que ya existen', () => {
    for (const o of roots) expect(ids(possibleEffects(roots, o.id, o.perspective))).toEqual(expect.arrayContaining(o.drives));
  });
  it('no ofrece ciclos ni efectos hacia abajo', () => {
    expect(ids(possibleEffects(roots, '2', 'financiera'))).toEqual(['1']);
    expect(ids(possibleEffects(roots, '1', 'financiera'))).toEqual([]);
    expect(ids(possibleEffects(roots, '3', 'sociedad'))).not.toContain('8');
  });
  it('al bajar un objetivo de perspectiva quita lo que lo impulsaba desde arriba', () => {
    const moved = dropDownwardLinks(roots.map((r) => (r.id === '1' ? { ...r, perspective: 'aprendizaje' } : r)));
    expect(moved.filter((r) => r.drives.includes('1'))).toEqual([]);
    expect(moved.find((r) => r.id === '3').drives).toEqual(['2']);
  });
});
