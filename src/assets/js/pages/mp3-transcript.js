const btn = document.getElementById('transcribe');
const input = document.getElementById('audioInput');
const choose = document.getElementById('choose-track');
const message = document.getElementById('messageAI');
const transcript = document.getElementById('transcript');
const output = document.getElementById('transcriptArea');
const options = { expectedInputs: [{ type: 'audio' }] };
const unsupported = 'Audio transcription is unavailable here. Open this page in Chrome with the on-device audio model enabled.';

async function init() {
  try {
    const status = await window.LanguageModel?.availability(options);
    if (!status || status === 'unavailable') {
      message.textContent = unsupported;
      return;
    }
    choose.disabled = input.disabled = false;
    message.textContent = status === 'available'
      ? 'Ready. Your audio stays in this browser.'
      : 'Chrome needs to download the model when you first transcribe. Your audio stays on this device.';
  } catch {
    message.textContent = unsupported;
  }
}

const copy = document.getElementById('copy-text');
const save = document.getElementById('save-text');
const note = document.getElementById('export-status');
let file;

function selectFile(selected, multiple = false) {
  file = selected;
  output.value = note.textContent = '';
  transcript.hidden = copy.disabled = save.disabled = true;
  const error = multiple ? 'Choose one MP3 at a time.'
    : !file ? 'Choose an MP3 first.'
    : !/\.mp3$/i.test(file.name) ? 'Choose a file ending in .mp3.'
    : !file.size || file.size > 2 * 1024 * 1024 ? 'Choose a non-empty MP3 up to 2 MB.' : '';
  message.textContent = error || 'Ready to transcribe ' + file.name;
  btn.disabled = Boolean(error);
  input.setAttribute('aria-invalid', String(Boolean(error)));
  document.getElementById('track-action').textContent = error ? 'Choose MP3' : 'Change MP3';
  document.getElementById('track-name').textContent = error ? 'Voice notes' : file.name;
}
choose.addEventListener('click', () => input.click());
input.addEventListener('change', () => selectFile(input.files[0]));
for (const drop of document.querySelectorAll('.drop, .tape')) {
  drop.addEventListener('dragover', event => {
    event.preventDefault();
    if (!input.disabled) drop.classList.add('over');
  });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', event => {
    event.preventDefault();
    drop.classList.remove('over');
    if (input.disabled) return;
    input.files = event.dataTransfer.files;
    selectFile(input.files[0], input.files.length > 1);
  });
}
copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(output.value);
    note.textContent = 'Text copied.';
  } catch {
    output.focus();
    output.select();
    note.textContent = 'Text selected. Use your device’s Copy command.';
  }
});
save.addEventListener('click', () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([output.value], { type: 'text/plain;charset=utf-8' }));
  link.download = file.name.replace(/\.mp3$/i, '') + '.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});

btn.addEventListener('click', async () => {
  if (!file || btn.disabled) return;
  selectFile(file);
  choose.disabled = input.disabled = btn.disabled = true;
  document.body.classList.add('recording');
  message.textContent = 'Preparing the audio model…';
  let session;
  try {
    session = await LanguageModel.create(options);
    message.textContent = 'Transcribing…';
    const stream = session.promptStreaming([{
      role: 'user',
      content: [
        { type: 'text', value: 'Transcribe the entire audio word for word. Return only the transcript.' },
        { type: 'audio', value: await file.arrayBuffer() }
      ]
    }]);
    transcript.hidden = false;
    for await (const chunk of stream) output.value += chunk;
    message.textContent = output.value.trim() ? 'Transcript ready.' : 'No speech detected. Try another recording.';
  } catch {
    output.value = '';
    message.textContent = 'Transcription failed. Check that Chrome supports this audio model or try a shorter MP3.';
  } finally {
    document.body.classList.remove('recording');
    transcript.hidden = copy.disabled = save.disabled = !output.value.trim();
    choose.disabled = input.disabled = btn.disabled = false;
    session?.destroy?.();
  }
});

init();
