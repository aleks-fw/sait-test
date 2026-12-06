import { questions } from './questions.js';
import { exampleStatistics, participantScores, timeUntilNextBatch } from './statistics.js?v=2';

const get = (id) => document.getElementById(id);
const total = questions.length;
const letters = ['А', 'Б', 'В', 'Г'];
const formatNumber = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const panels = [get('cover'), get('quiz'), get('results')];
let position = 0;
let answers = [];
let statsTimer;


function openPanel(panel, title) {
  for (const item of panels) item.hidden = item.id !== panel;
  document.body.classList.toggle('inside', panel !== 'cover');
  window.scrollTo(0, 0);
  if (title) get(title).focus({ preventScroll: true });
}

function enterQuestion() {
  const question = questions[position];
  get('question-number').textContent = `Вопрос ${position + 1} из ${total}`;
  get('question-topic').textContent = question.topic;
  const progress = get('progress');
  progress.setAttribute('aria-valuemax', total);
  progress.setAttribute('aria-valuenow', position + 1);
  progress.firstElementChild.style.width = `${(position + 1) / total * 100}%`;
  get('question-title').textContent = question.title;

  const options = question.options.map((text, index) => {
    const label = document.createElement('label');
    label.className = 'option';
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'answer';
    radio.value = index;
    radio.checked = answers[position] === index;
    const letter = element('span', letters[index], 'letter');
    letter.setAttribute('aria-hidden', 'true');
    label.append(radio, letter, element('span', text));
    return label;
  });
  get('options').replaceChildren(...options);
  const next = get('next');
  next.disabled = answers[position] === undefined;
  next.textContent = position === total - 1 ? 'Завершить тест' : 'Далее';
  get('back').innerHTML = position ? '<span aria-hidden="true">←</span> Назад' : '<span aria-hidden="true">←</span> К началу';

  if (!reducedMotion.matches) {
    get('question-body').getAnimations().forEach(animation => animation.cancel());
    get('question-body').animate([
      { opacity: .15, transform: 'translateY(8px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ], { duration: 300, easing: 'cubic-bezier(.2,.8,.25,1)' });
  }
  get('question-title').focus({ preventScroll: true });
}

function startAttempt() {
  position = 0;
  answers = [];
  openPanel('quiz');
  enterQuestion();
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function showResult() {
  const score = questions.filter((question, index) => question.correct === answers[index]).length;
  get('score').textContent = score;
  const review = questions.map((question, index) => {
    const correct = question.correct === answers[index];
    const entry = element('li');
    const source = element('a', question.publisher);
    source.href = question.source;
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    const explanation = element('p', question.explanation + ' ');
    explanation.append(source);
    entry.append(element('h3', question.title));
    if (!correct) entry.append(element('p', 'Ваш ответ — ' + question.options[answers[index]], 'verdict missed'));
    entry.append(element('p', (correct ? 'Верно — ' : 'Правильный ответ — ') + question.options[question.correct], 'verdict'), explanation);
    return entry;
  });
  get('review-list').replaceChildren(...review);
  openPanel('results', 'result-title');
  updateStatistics();
}

function renderStatistics(target, stats) {
  const summary = element('div', undefined, 'stats-summary');
  for (const [value, caption] of [
    [formatNumber.format(stats.attempts), 'Прохождения'],
    [stats.average === null ? '—' : formatNumber.format(stats.average) + ' из ' + total, 'Средний балл'],
  ]) {
    const metric = element('div');
    metric.append(element('strong', value), element('span', caption));
    summary.append(metric);
  }
  const histogram = element('ul', undefined, 'histogram');
  histogram.setAttribute('aria-label', 'Число прохождений по баллам');
  const max = Math.max(...stats.distribution, 1);
  for (const [score, count] of stats.distribution.entries()) {
    const bin = element('li');
    bin.setAttribute('aria-label', `Балл ${score}. Прохождений ${formatNumber.format(count)}`);
    const column = element('div', undefined, 'column');
    const bar = element('div', undefined, 'bar');
    bar.style.setProperty('--bar', `${count / max * 100}%`);
    column.append(bar);
    bin.append(element('span', formatNumber.format(count), 'bar-count'), column, element('small', score));
    histogram.append(bin);
  }
  target.replaceChildren(summary, element('h3', 'Распределение баллов', 'chart-heading'), histogram);
}

function updateStatistics() {
  clearTimeout(statsTimer);
  const targets = [];
  if (!get('results').hidden) targets.push(get('inline-stats'));
  if (get('stats-dialog').open) targets.push(get('dialog-stats'));
  if (!targets.length) return;

  const now = Date.now();
  const stats = exampleStatistics(now);
  for (const target of targets) renderStatistics(target, stats);
  statsTimer = setTimeout(updateStatistics, timeUntilNextBatch(now) + 30);
}

for (const id of ['inline-stats', 'dialog-stats']) {
  const details = element('details', undefined, 'participant-list');
  const label = element('summary', 'Условные участники (' + participantScores.length + ')');
  const list = element('ul', undefined, 'participant-scores');
  for (const [index, score] of participantScores.entries()) {
    const row = element('li');
    row.append(element('span', 'Участник ' + (index + 1)), element('strong', score + ' из ' + total));
    list.append(row);
  }
  details.append(label, list);
  get(id).after(details);
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) updateStatistics();
});
get('start').addEventListener('click', startAttempt);
get('restart').addEventListener('click', startAttempt);
get('show-stats').addEventListener('click', () => {
  get('stats-dialog').showModal();
  updateStatistics();
});
get('review').addEventListener('click', () => {
  get('review-title').focus({ preventScroll: true });
  get('review-title').scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth' });
});
get('back').addEventListener('click', () => {
  if (position === 0) {
    openPanel('cover', 'cover-title');
    get('start').focus({ preventScroll: true });
    return;
  }
  position -= 1;
  enterQuestion();
});
get('options').addEventListener('change', (event) => {
  answers[position] = Number(event.target.value);
  get('next').disabled = false;
});
get('question-form').addEventListener('submit', (event) => {
  event.preventDefault();
  if (answers[position] === undefined) return;
  if (position === total - 1) {
    showResult();
    return;
  }
  position += 1;
  enterQuestion();
});
