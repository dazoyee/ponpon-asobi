import { describe, expect, it } from 'vitest';
import { animalNamed, animals, drawAnimal } from '../../src/art/animals';
import { drawEgg, drawShellBottom, drawShellTop, eggs } from '../../src/art/eggs';
import { drawFood, foods } from '../../src/art/foods';
import { drawHole, drawShape, shapes } from '../../src/art/shapes';
import { drawVehicle, drawWagon, vehicles } from '../../src/art/vehicles';

const KANA = /^[ぁ-ゖー]+$/;

describe('絵と名前', () => {
  it('名前は重複せず、すべてひらがなで書く', () => {
    for (const group of [animals, foods, shapes, vehicles]) {
      const names = group.map(({ name }) => name);
      expect(new Set(names).size).toBe(names.length);
      for (const name of names) expect(name).toMatch(KANA);
    }
  });

  it('どの卵からも、絵のある動物が生まれる', () => {
    for (const { animal } of eggs) expect(animalNamed(animal).name).toBe(animal);
  });

  it('座標に計算の誤りがない', () => {
    const drawings = [
      ...animals.map((animal) => drawAnimal(animal, { paws: true })),
      ...foods.map(drawFood),
      ...shapes.flatMap((shape) => [drawShape(shape), drawHole(shape)]),
      ...vehicles.map(drawVehicle),
      ...[true, false].map((front) => drawWagon('#e8402f', front)),
      ...eggs.flatMap((egg) => [drawEgg(egg, 3), drawShellTop(egg), drawShellBottom(egg)]),
    ];
    for (const drawing of drawings) expect(drawing).not.toMatch(/NaN|undefined/);
  });
});
