const day = 24 * 60 * 60 * 1000;
const startedAt = Date.parse('2026-11-29T19:43:03.995Z');
const scorePairs = [
  [4, 6], [3, 5], [2, 4], [4, 5], [5, 6], [3, 6], [1, 5],
];

export function exampleStatistics(now = Date.now()) {
  const daysElapsed = Math.floor(Math.max(0, now - startedAt) / day);
  const distribution = Array(7).fill(0);
  const batches = daysElapsed + 1;
  let totalScore = 0;

  for (const [index, [first, second]] of scorePairs.entries()) {
    const occurrences = Math.floor((batches + scorePairs.length - 1 - index) / scorePairs.length);
    distribution[first] += occurrences;
    distribution[second] += occurrences;
    totalScore += (first + second) * occurrences;
  }

  const attempts = batches * 2;
  return { attempts, average: totalScore / attempts, distribution };
}

export function timeUntilNextBatch(now = Date.now()) {
  return now < startedAt ? startedAt - now + day : day - (now - startedAt) % day;
}
