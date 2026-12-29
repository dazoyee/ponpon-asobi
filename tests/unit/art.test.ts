import { describe, expect, it } from 'vitest';
import { animals, drawAnimal } from '../../src/art/animals';
import { drawFood, foods } from '../../src/art/foods';
import { drawHole, drawShape, shapes } from '../../src/art/shapes';

const KANA = /^[ぁ-ゖー]+$/;

describe('絵と名前', () => {
  it('名前は重複せず、すべてひらがなで書く', () => {
    for (const group of [animals, foods, shapes]) {
      const names = group.map(({ name }) => name);
      expect(new Set(names).size).toBe(names.length);
      for (const name of names) expect(name).toMatch(KANA);
    }
  });

  it('座標に計算の誤りがない', () => {
    const drawings = [
      ...animals.map((animal) => drawAnimal(animal, { paws: true })),
      ...foods.map(drawFood),
      ...shapes.flatMap((shape) => [drawShape(shape), drawHole(shape)]),
    ];
    for (const drawing of drawings) expect(drawing).not.toMatch(/NaN|undefined/);
  });
});
