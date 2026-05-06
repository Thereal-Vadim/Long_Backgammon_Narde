export function rollDice(): [number, number] {
  const die1 = Math.floor(Math.random() * 6) + 1;
  const die2 = Math.floor(Math.random() * 6) + 1;
  return [die1, die2];
}

/**
 * В длинных нардах, если выпадает дубль (например, 5-5), 
 * игрок получает 4 хода этим значением.
 */
export function getInitialMoves(dice: [number, number]): number[] {
  if (dice[0] === dice[1]) {
    return [dice[0], dice[0], dice[0], dice[0]];
  }
  return [dice[0], dice[1]];
}

/** Alpha for left/right die visuals: goes dim when that die's move(s) are spent. */
const SPENT_DIE_ALPHA = 0.38;

export function getDiceVisualAlphas(dice: [number, number], movesLeft: number[]): [number, number] {
  const [d0, d1] = dice;
  if (d0 !== d1) {
    const a0 = movesLeft.includes(d0) ? 1 : SPENT_DIE_ALPHA;
    const a1 = movesLeft.includes(d1) ? 1 : SPENT_DIE_ALPHA;
    return [a0, a1];
  }
  const consumed = 4 - movesLeft.length;
  const dimHalf = (c: number) => 1 - (1 - SPENT_DIE_ALPHA) * Math.min(1, c / 2);
  return [dimHalf(Math.min(consumed, 2)), dimHalf(Math.max(0, consumed - 2))];
}
