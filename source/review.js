const localTextLimit = 40000;
const modelTextLimit = 12000;
const phraseWidth = 8;
const sampleText = `Evaluating Campus Network Latency

Abstract—This study compares three ways to measure campus network latency. We recorded sixteen traces from fixed access points across four buildings. The median latency was lower in the evening when fewer devices were active.
Index Terms—Campus networks, latency, performance evaluation

I. Introduction
Measuring campus network latency at consistent intervals makes results easier to compare. Prior work gives additional context for interpreting the traces [2].

II. Methods
The measurement software recorded one sample every fifteen seconds. We grouped readings by location and time of day [1].

References
[1] J. Rivera, “Campus network measurements,” Sample Journal, 2024.
[2] A. Shah, “Comparing wireless latency,” Sample Proceedings, 2023.`;
const sampleReference = 'Independent reference excerpt. Measuring campus network latency at consistent intervals makes results easier to compare. Traces should include timing and collection details.';

function words(text) {
  return Array.from(text.matchAll(/[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}\p{N}]+)*/gu), match => ({
    normalized: match[0].normalize('NFKC').toLowerCase().replaceAll('’', "'"),
    start: match.index,
    end: match.index + match[0].length
  }));
}

function fingerprints(tokens) {
  const values = tokens.map(token => token.normalized);
  return Array.from({ length: Math.max(0, values.length - phraseWidth + 1) }, (_, index) =>
    values.slice(index, index + phraseWidth).join(' '));
}

export function compareReference(submitted, reference) {
  const original = String(submitted).slice(0, localTextLimit);
  const source = String(reference).slice(0, localTextLimit);
  const targetWords = words(original);
  const sourceWords = words(source);
  const sourcePhrases = new Set(fingerprints(sourceWords));
  const result = { compared: Boolean(source.trim()), words: targetWords.length, matched: 0, spans: [], excerpts: [] };
  if (targetWords.length < phraseWidth || sourceWords.length < phraseWidth) return result;

  const starts = fingerprints(targetWords);
  let previousEnd = -1;
  let start = -1;
  for (let index = 0; index < starts.length; index += 1) {
    if (!sourcePhrases.has(starts[index])) continue;
    if (index > previousEnd) {
      if (start >= 0) result.spans.push([start, previousEnd]);
      start = index;
    }
    previousEnd = index + phraseWidth;
  }
  if (start >= 0) result.spans.push([start, previousEnd]);

  const ranges = result.spans;
  result.matched = ranges.reduce((count, [first, last]) => count + last - first, 0);
  result.spans = ranges.map(([first, last]) => [targetWords[first].start, targetWords[last - 1].end]);
  const excerpts = ranges.map(([first, last]) => ({
    text: original.slice(targetWords[first].start, targetWords[Math.min(first + 36, last) - 1].end),
    length: last - first,
    truncated: last - first > 36
  }));
  result.excerpts = Array.from(new Map(excerpts.map(item => [item.text.toLowerCase(), item])).values())
    .sort((first, second) => second.length - first.length).slice(0, 6);
  return result;
}

const headingPrefix = '(?:(?:[IVXLCDM]+|[0-9]+)\\.\\s+)?';
const section = (term) => new RegExp('^\\s*' + headingPrefix + '(?:' + term + ')(?:\\s*[:.\\u2013\\u2014-]\\s*(.*)|\\s*)$', 'i');
const abstractHeading = section('abstract');
const keywordHeading = section('index terms|key\\s*words');
const referenceHeading = section('references|bibliography');
const nextSection = new RegExp('^\\s*(?:(?:[IVXLCDM]+|[0-9]+)\\.\\s+|(?:introduction|methods|methodology|results|discussion|conclusion)(?:\\s*$|\\s*[:\\u2013\\u2014-]))', 'i');
const citation = /\[\s*(\d{1,6})(?:\s*[–—-]\s*(\d{1,6}))?\s*\](?:\s*[–—-]\s*\[\s*(\d{1,6})\s*\])?/g;

function citationsIn(text) {
  return Array.from(text.matchAll(citation)).flatMap(([, first, innerEnd, outerEnd]) => {
    const from = Number(first);
    const through = Number(outerEnd ?? innerEnd ?? first);
    if (through < from || through - from > 100) return [from];
    return Array.from({ length: through - from + 1 }, (_, offset) => from + offset);
  });
}

function sectionText(lines, index, regex) {
  if (index < 0) return '';
  const first = lines[index].match(regex)?.[1] || '';
  const next = [];
  for (const line of lines.slice(index + 1)) {
    if (keywordHeading.test(line) || referenceHeading.test(line) || nextSection.test(line)) break;
    next.push(line);
  }
  return [first, ...next].join('\n').trim();
}

export function scanIEEE(value) {
  const text = String(value).slice(0, localTextLimit).trim();
  const lines = text.split(/\r?\n/);
  const abstractAt = lines.findIndex(line => abstractHeading.test(line));
  const termsAt = lines.findIndex(line => keywordHeading.test(line));
  const referencesAt = lines.findIndex(line => referenceHeading.test(line));
  const abstract = sectionText(lines, abstractAt, abstractHeading);
  const abstractWords = words(abstract).length;
  const termsText = termsAt < 0 ? '' : lines[termsAt].match(keywordHeading)?.[1] || lines[termsAt + 1] || '';
  const terms = termsText.split(/[,;]/).map(term => term.trim().replace(/\.$/, '')).filter(Boolean);
  const body = (referencesAt >= 0 ? lines.slice(0, referencesAt) : lines).join('\n');
  const numbers = [...new Set(citationsIn(body))];
  const referenceEntries = referencesAt < 0 ? [] : lines.slice(referencesAt + 1)
    .map(line => line.match(/^\s*\[\s*(\d+)\s*\]/)?.[1]).filter(Boolean).map(Number);
  const missing = numbers.filter(number => !referenceEntries.includes(number));
  const distinctReferences = new Set(referenceEntries);
  const abstractHasCitations = Boolean(citationsIn(abstract).length);
  const abstractHasMultipleParagraphs = /\n\s*\n/.test(abstract);
  const abstractFits = Boolean(abstractWords && !abstractHasCitations && !abstractHasMultipleParagraphs && abstractWords <= 250);
  const citationOrderFits = Boolean(numbers.length && numbers.every((number, index) => number === index + 1));
  const headings = [
    { title: 'Abstract', ok: abstractFits, note: abstractAt < 0 ? 'Add an Abstract heading when reviewing a complete paper.' :
      abstractWords === 0 ? 'Add the abstract text below its heading.' :
      [`Abstract text detected · ${abstractWords} words.`,
        abstractWords > 250 ? 'Compare its length with your venue’s word limit.' : '',
        abstractHasMultipleParagraphs ? 'Compare the paragraph structure with the venue template.' : '',
        abstractHasCitations ? 'Review citations in the abstract and follow the venue’s requirements.' : ''].filter(Boolean).join(' ') },
    { title: 'Index terms or keywords', ok: terms.length >= 3 && terms.length <= 5, note: terms.length ?
      `Found ${terms.length} terms. Review count and ordering against your venue’s author guidance.` :
      'Add labeled index terms or keywords after the abstract if your venue requests them.' },
    { title: 'Numbered citations', ok: citationOrderFits, note: numbers.length ?
      (citationOrderFits ? `Detected citations in first-appearance order · ${citationLabels(numbers)}.` :
        `Review first-appearance order · found ${citationLabels(numbers)}.`) :
      'Square-bracket reference citations can help connect claims to sources when the paper cites prior work.' },
    { title: 'References', ok: Boolean(referenceEntries.length && numbers.length && !missing.length && referenceEntries.length === distinctReferences.size), note:
      referencesAt < 0 ? 'Look for a References section when checking a complete paper.' :
      !referenceEntries.length ? 'No square-bracket reference labels were found below the heading.' :
      [`Found ${referenceEntries.length} numbered entries.`,
        missing.length ? `Check the reference entries for ${citationLabels(missing)}.` : '',
        referenceEntries.length !== distinctReferences.size ? 'Check repeated reference labels.' : '',
        !numbers.length ? 'Verify each entry is cited in the paper.' : ''].filter(Boolean).join(' ') }
  ];
  return { words: words(text).length, headings };
}

function citationLabels(numbers) {
  return numbers.slice(0, 12).map(number => `[${number}]`).join(', ') + (numbers.length > 12 ? '…' : '');
}

function renderLocal(analysis, h) {
  const { ieee, overlap } = analysis;
  const percentage = overlap.words ? Math.round(overlap.matched * 100 / overlap.words) : 0;
  const comparison = !overlap.compared ? 'Add reference text to look for matching phrases.' :
    overlap.matched > 0 ? `${overlap.matched} of ${overlap.words} words fall inside matching sequences (${percentage}%). Review quotations and citations for the highlighted phrases.` :
      'No sequences of eight matching words were found in the supplied reference.';
  return `<section class="review-result-panel"><div class="review-result-title"><h3>Reference overlap</h3>
      <span class="review-tag ${overlap.matched ? 'review-tag-attention' : ''}">${overlap.compared ? 'Supplied source' : 'Reference optional'}</span></div>
      <p>${h(comparison)}</p>
      ${overlap.excerpts.length ? `<ul class="review-excerpts">${overlap.excerpts.map(item =>
        `<li><mark>${h(item.text + (item.truncated ? '…' : ''))}</mark></li>`).join('')}</ul>` : ''}
      <p class="review-result-note">Compares sequences of eight words, ignoring case and punctuation. A match flags potential overlap for review. This check uses only the reference supplied here.</p>
    </section>
    <section class="review-result-panel"><div class="review-result-title"><h3>IEEE text checklist</h3><span class="review-tag">${ieee.words} words</span></div>
      <ul class="review-checks">${ieee.headings.map(item => `<li>
        <div><strong>${h(item.title)}</strong><p>${h(item.note)}</p></div>
        <span class="review-tag ${item.ok ? 'review-tag-found' : 'review-tag-attention'}">${item.ok ? 'Found' : 'Review'}</span>
      </li>`).join('')}</ul>
      <p class="review-result-note">This text check leaves layout, fonts, spacing and source validity for manual review using your venue’s template.</p>
      <a class="review-source-link" href="https://conferences.ieeeauthorcenter.ieee.org/write-your-paper/authoring-tools-and-templates/" target="_blank" rel="noopener noreferrer">IEEE Author Center templates</a>
    </section>`;
}

function renderModel(result, h) {
  if (!(typeof result?.summary === 'string' && Array.isArray(result.suggestions))) throw new Error('Unexpected model response.');
  return `<section class="review-result-panel review-result-model"><div class="review-result-title"><h3>Live Copilot feedback</h3><span class="review-tag review-tag-ai">Model assisted</span></div>
    <p>${h(result.summary)}</p>
    ${result.suggestions.length ? `<ul class="review-checks">${result.suggestions.map(item => `<li><div><strong>${h(item.category)}</strong><p>${h(item.observation)}</p><p>${h(item.suggestion)}</p></div></li>`).join('')}</ul>` : ''}
    <p class="review-result-note">Confirm suggestions against your assignment brief and required IEEE template.</p>
  </section>`;
}

export function mountReview(root, { profile, h, icon, call, listSubmittedTexts }) {
  if (!['student', 'teacher', 'admin'].includes(profile?.role) || profile?.status === 'pending') {
    root.innerHTML = `<div class="page-intro"><div><h1>Academic text review</h1><p>Sign in with an eligible account to open this workspace.</p></div></div>`;
    return;
  }

  root.innerHTML = `<section class="review-workspace">
    <div class="page-intro"><div><h1>Academic text review</h1><p>Find passages to cite and check common IEEE writing conventions.</p></div></div>
    <div class="review-layout">
      <form class="card review-form" data-review-form>
        <div class="review-card-heading"><span class="review-icon">${icon('file-text')}</span><div><h2>Submission text</h2><p>Paste a draft or load a saved submission.</p></div></div>
        <div class="review-pick" hidden>
          <label for="review-submission">Saved submission</label>
          <select id="review-submission" aria-describedby="review-submission-status"><option value="">Select a submission</option></select>
          <p class="review-source-status" id="review-submission-status" role="status"></p>
        </div>
        <label for="review-text">Submitted text</label>
        <textarea id="review-text" name="text" rows="11" placeholder="Paste your paper, abstract, or a section of your project…" maxlength="${localTextLimit}" required></textarea>
        <div class="review-input-meta"><button type="button" class="review-link-button" data-review-sample>Try a sample</button><span data-review-count>0 / 40,000 characters</span></div>
        <label for="review-reference">Reference text <span>Optional</span></label>
        <textarea id="review-reference" name="reference" rows="4" placeholder="Paste a passage from a source to compare…" maxlength="${localTextLimit}"></textarea>
        <div class="review-actions"><button type="submit" class="btn btn-primary">${icon('scan-text')} Run checks</button>
          ${typeof call === 'function' ? `<button type="button" class="btn btn-outline" data-review-model>${icon('sparkles')} Request live analysis</button>` : ''}
        </div>
        ${typeof call === 'function' ? '<p class="review-help">Live analysis sends the submitted text to the configured AI provider. Reference text stays in your browser.</p>' : ''}
        <p class="review-live-status" role="status" data-review-status></p>
      </form>
      <section class="card review-output" aria-labelledby="review-findings-title">
        <div class="review-card-heading"><span class="review-icon review-icon-accent">${icon('clipboard-check')}</span><div><h2 id="review-findings-title">Review findings</h2><p>Reference matches and writing conventions.</p></div></div>
        <div data-review-findings><div class="review-empty"><span class="review-icon">${icon('scan-text')}</span><strong>Ready when you are</strong><p>Run checks to see highlighted matches and IEEE findings here.</p></div></div>
        <div data-review-model-results></div>
      </section>
    </div>
  </section>`;
  const form = root.querySelector('[data-review-form]');
  const textField = form.elements.text;
  const referenceField = form.elements.reference;
  const counter = form.querySelector('[data-review-count]');
  const picker = form.querySelector('#review-submission');
  const sourceStatus = form.querySelector('#review-submission-status');
  const status = form.querySelector('[data-review-status]');
  const results = root.querySelector('[data-review-findings]');
  const modelResults = root.querySelector('[data-review-model-results]');
  const aiButton = form.querySelector('[data-review-model]');
  const runButton = form.querySelector('[type=submit]');
  const formatter = new Intl.NumberFormat();
  let sourceRun = 0;
  let modelRun = 0;
  let sourceLoading = false;
  let modelLoading = false;

  function updateCounter() {
    counter.textContent = `${formatter.format(textField.value.length)} / ${formatter.format(localTextLimit)} characters`;
  }
  function runLocal(text) {
    results.innerHTML = renderLocal({ ieee: scanIEEE(text), overlap: compareReference(text, referenceField.value) }, h);
  }
  function updateButtons() {
    runButton.disabled = sourceLoading;
    if (aiButton) aiButton.disabled = sourceLoading || modelLoading;
  }
  function clearPriorFindings() {
    if (results.querySelector('.review-result-panel') || modelResults.innerHTML) {
      results.innerHTML = '<p class="review-stale">Your text changed. Run checks again for updated findings.</p>';
      modelResults.innerHTML = '';
    }
    modelRun += 1;
    modelLoading = false;
    status.textContent = '';
    updateButtons();
  }
  function useManualText() {
    sourceRun += 1;
    sourceLoading = false;
    if (picker.value) {
      picker.value = '';
      sourceStatus.textContent = '';
    }
    updateCounter();
    clearPriorFindings();
  }

  textField.addEventListener('input', useManualText);
  referenceField.addEventListener('input', clearPriorFindings);
  form.querySelector('[data-review-sample]').addEventListener('click', () => {
    textField.value = sampleText;
    referenceField.value = sampleReference;
    useManualText();
    textField.focus();
  });

  if (typeof listSubmittedTexts === 'function') {
    picker.parentElement.hidden = false;
    picker.disabled = true;
    sourceStatus.textContent = 'Looking up saved submissions…';
    Promise.resolve().then(listSubmittedTexts).then(items => {
      if (!root.contains(form)) return;
      const choices = (Array.isArray(items) ? items : []).filter(item =>
        (typeof item?.text === 'string' && item.text.trim()) || typeof item?.loadText === 'function');
      sourceStatus.textContent = choices.length ? '' : 'No saved submissions with reviewable text yet.';
      if (!choices.length) return;
      choices.forEach((item, index) => picker.add(new Option(item.title || 'Submission', index)));
      picker.disabled = false;
      picker.addEventListener('change', async () => {
        const selection = ++sourceRun;
        const choice = picker.value === '' ? null : choices[Number(picker.value)];
        sourceLoading = Boolean(choice);
        sourceStatus.textContent = choice ? 'Loading submission text…' : '';
        clearPriorFindings();
        if (!choice) return;
        try {
          const text = typeof choice.text === 'string' && choice.text.trim() ? choice.text : await choice.loadText();
          if (selection !== sourceRun || !root.contains(form)) return;
          if (typeof text !== 'string' || !text.trim()) throw new Error('Missing submission text.');
          textField.value = text.slice(0, localTextLimit);
          updateCounter();
          sourceStatus.textContent = text.length > localTextLimit
            ? 'Loaded the first 40,000 characters of the submission.' : 'Submission text loaded.';
        } catch {
          if (selection !== sourceRun || !root.contains(form)) return;
          picker.value = '';
          sourceStatus.textContent = 'Submission text could not be loaded. You can paste it below.';
        } finally {
          if (selection === sourceRun && root.contains(form)) {
            sourceLoading = false;
            updateButtons();
          }
        }
      });
    }).catch(() => {
      if (root.contains(form)) sourceStatus.textContent = 'Saved submissions could not be loaded. You can paste text below.';
    });
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (sourceLoading) return;
    if (!textField.value.trim()) { status.textContent = 'Paste some submitted text to run checks.'; textField.focus(); return; }
    runLocal(textField.value);
    status.textContent = 'Review findings updated.';
  });

  aiButton?.addEventListener('click', async () => {
    if (sourceLoading || modelLoading) return;
    const text = textField.value.trim();
    if (!text) { status.textContent = 'Paste some submitted text to request live analysis.'; textField.focus(); return; }
    if (text.length > modelTextLimit) {
      status.textContent = `Live analysis accepts up to ${formatter.format(modelTextLimit)} characters. Try a section of the draft.`;
      return;
    }
    const review = ++modelRun;
    modelLoading = true;
    updateButtons();
    status.textContent = 'Requesting live analysis…';
    modelResults.innerHTML = '';
    runLocal(text);
    try {
      const result = await call('analyzeAcademicText', { text });
      if (review !== modelRun || !root.contains(form)) return;
      modelResults.innerHTML = renderModel(result?.data ?? result, h);
      status.textContent = 'Live Copilot feedback is ready.';
    } catch (error) {
      if (review !== modelRun || !root.contains(form)) return;
      status.textContent = error?.code === 'functions/resource-exhausted'
        ? 'The live Copilot review limit is reached. Local checks are available.'
        : 'Live Copilot is unavailable. Local checks are available.';
    } finally {
      if (review === modelRun && root.contains(form)) {
        modelLoading = false;
        updateButtons();
      }
    }
  });
}
