// All examples are local illustrations. No user input or model calls.
(() => {
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];

  // The walkthrough order differs from the spatial order of the return arrow.
  const stages = [
    {
      id: 'question', title: 'A question in Vietnamese',
      text: '“Which subject in Garden Ecology covers pollination?” The student can ask in English, Chinese or Vietnamese. Here’s their question in Vietnamese.',
      example: '“Trong chương trình Sinh thái vườn, môn nào dạy về sự thụ phấn?”', lang: 'vi'
    },
    {
      id: 'language', title: 'Recognise the language',
      text: 'The language agent uses character patterns and a model prompt to identify the language. It keeps the language code so it can translate the reply later.',
      example: 'The agent tags the question with “vi” for Vietnamese. The other supported codes are “en” and “zh”.'
    },
    {
      id: 'intent', title: 'Check the question',
      text: 'The classifier checks for spam, gibberish, profanity, harmful intent and incoherent text. Invalid input gets a short message. For valid questions, the language agent translates into English if needed.',
      example: '“Which subject in Garden Ecology covers pollination?” Both searches receive this question and up to five previous exchanges.'
    },
    {
      id: 'rag', title: 'Search the handbook',
      text: 'One search finds similar passages using FAISS. Another uses BM25 to find matching terms. The pipeline removes duplicates and grades the passages for relevance.',
      example: 'A subject description says that Plant Biology covers pollination by insects.'
    },
    {
      id: 'graph', title: 'Connect subjects to courses',
      text: 'The other route extracts names from the question, finds them in a Neo4j knowledge graph and follows links to related records. It also searches for related text.',
      example: 'The record for the Garden Ecology diploma mentions Plant Biology. This ties the subject to the student’s program.'
    },
    {
      id: 'output', title: 'Write one answer',
      text: 'The output agent takes the English question, the two search pipelines’ answers and any source context passed along. Its job is to give the student one concise reply.',
      example: '“Plant Biology is part of the Garden Ecology diploma. It covers pollination by insects.”'
    },
    {
      id: 'verifier', title: 'Check the draft',
      text: 'The verification agent compares the question and draft with the evidence it receives. It can label the draft grounded, insufficient or hallucinated. Only the last verdict replaces the draft.',
      example: 'With both the subject description and the diploma link, the draft is grounded. What if one is missing? Try changing the evidence below.'
    },
    {
      id: 'answer', title: 'Reply in Vietnamese',
      text: 'The reply goes back through the language agent. It uses the original language code to translate the answer, or leaves an English reply as it is.',
      example: '“Môn Sinh học thực vật thuộc chương trình Sinh thái vườn. Môn này đề cập đến sự thụ phấn nhờ côn trùng.”', lang: 'vi'
    }
  ];
  const inspector = $('.inspector');
  const modal = $('.blueprint dialog');
  const narrow = matchMedia('(max-width:800px)');
  const dismiss = $('.dismiss');
  let step = 0;

  function showStage(index) {
    step = (index + stages.length) % stages.length;
    const stage = stages[step];
    all('[data-step]').forEach(node => {
      node.setAttribute('aria-pressed', String(node.dataset.step === stage.id));
    });
    $('#step-number').textContent = 'Stage ' + (step + 1) + ' of ' + stages.length;
    $('#step-title').textContent = stage.title;
    $('#step-text').textContent = stage.text;
    $('#step-example').lang = stage.lang || 'en';
    $('#step-example').textContent = stage.example;
    $('.next').firstChild.textContent = step === stages.length - 1 ? 'Start again ' : 'Next stage ';
    if (modal.open) modal.scrollTop = 0;
  }

  const canOpenModal = typeof modal.showModal === 'function';
  if (canOpenModal) $('.blueprint').classList.add('enhanced');
  $('.example').hidden = $('.guide').hidden = $('.step-controls').hidden = false;
  all('[data-step]').forEach(node => {
    node.disabled = false;
    node.addEventListener('click', () => {
      showStage(stages.findIndex(stage => stage.id === node.dataset.step));
      if (narrow.matches && canOpenModal) {
        modal.append(inspector);
        dismiss.hidden = false;
        modal.showModal();
      }
    });
  });
  $('.previous').addEventListener('click', () => showStage(step - 1));
  $('.next').addEventListener('click', () => showStage(step + 1));
  dismiss.addEventListener('click', () => modal.close());
  modal.addEventListener('click', event => {
    if (event.target === modal) {
      const box = modal.getBoundingClientRect();
      if (event.clientY < box.top || event.clientY > box.bottom ||
          event.clientX < box.left || event.clientX > box.right) modal.close();
    }
  });
  modal.addEventListener('close', () => {
    dismiss.hidden = true;
    $('.inspector-slot').append(inspector);
  });
  narrow.addEventListener('change', () => { if (modal.open) modal.close(); });
  showStage(0);

  function choices(selector, select) {
    const group = $(selector);
    const buttons = [...group.querySelectorAll('button')];
    group.hidden = false;
    buttons.forEach((button, index) => {
      button.addEventListener('click', () => {
        buttons.forEach(b => b.setAttribute('aria-pressed', String(button === b)));
        select(index);
      });
    });
  }

  const topics = [
    {subject: 'Plant Biology', topic: 'pollination', detail: 'pollination by insects'},
    {subject: 'Field Ecology', topic: 'bird surveys', detail: 'bird surveys and habitat mapping'},
    {subject: 'Soil Science', topic: 'composting', detail: 'composting and decomposition'}
  ];
  const verdicts = [
    {label: 'Grounded', reason: 'Both claims have support. The student receives the draft unchanged.'},
    {label: 'Insufficient', reason: 'The guide is too vague to confirm the topic. The prototype logs a warning but still sends the draft.'},
    {label: 'Hallucinated', reason: 'The guide contradicts the draft. The verifier replaces it with a fallback reply.'}
  ];
  let selectedTopic = 0;
  let evidence = 0;

  function verify() {
    const {subject, topic, detail} = topics[selectedTopic];
    const draft = $('#draft-text').textContent;
    const sources = [
      'The diploma includes ' + subject + '. Its guide lists ' + detail + '.',
      'The diploma includes ' + subject + '. Its guide only says “an introduction to the field”.',
      'The diploma includes ' + subject + '. Its guide explicitly says the subject does not cover ' + topic + '.'
    ];
    const {label, reason} = verdicts[evidence];
    $('#fixed').textContent = draft;
    $('#source').textContent = sources[evidence];
    $('.decision').dataset.verdict = label.toLowerCase();
    $('#verdict').textContent = label;
    $('#reason').textContent = reason;
    $('#sent').textContent = evidence === 2 ? "I don't have reliable information about that." : draft;
  }
  choices('#topics', index => {
    selectedTopic = index;
    const {subject, topic, detail} = topics[index];
    $('#topic-question em').textContent = topic;
    for (const part of ['.passage', '.edge', '.branch']) {
      all(part).forEach((node, i) => node.classList.toggle('chosen', i === index));
    }
    $('.graph').setAttribute('aria-label', 'Garden Ecology links to three subjects. ' + subject + ' is linked to ' + topic + '.');
    $('#draft-text').textContent = subject + ' is part of the Garden Ecology diploma. It covers ' + detail + '.';
    verify();
  });
  choices('#evidence', index => { evidence = index; verify(); });
  function showScores(index) {
    all('.chart').forEach((chart, i) => { chart.hidden = i !== index; });
  }
  choices('#sets', showScores);
  showScores(0);
})();
