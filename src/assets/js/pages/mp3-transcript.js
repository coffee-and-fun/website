const btn = document.getElementById('transcribe');
const input = document.getElementById('audioInput');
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
    input.disabled = false;
    message.textContent = status === 'available'
      ? 'Ready. Your audio stays in this browser.'
      : 'Chrome needs to download the model when you first transcribe. Your audio stays on this device.';
  } catch {
    message.textContent = unsupported;
  }
}

input.addEventListener('change', () => {
  const file = input.files[0];
  const error = !file ? 'Choose an MP3 first.'
    : !/\.mp3$/i.test(file.name) ? 'Choose a file ending in .mp3.'
    : !file.size || file.size > 2 * 1024 * 1024 ? 'Choose a non-empty MP3 up to 2 MB.' : '';
  message.textContent = error || 'Ready to transcribe ' + file.name;
  btn.disabled = Boolean(error);
  input.setAttribute('aria-invalid', String(Boolean(error)));
});

btn.addEventListener('click', async () => {
  const file = input.files[0];
  if (!file || btn.disabled) return;
  input.disabled = btn.disabled = true;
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
    output.value = '';
    transcript.hidden = false;
    for await (const chunk of stream) output.value += chunk;
    message.textContent = output.value.trim() ? 'Transcript ready.' : 'No speech detected. Try another recording.';
  } catch {
    message.textContent = 'Transcription failed. Check that Chrome supports this audio model or try a shorter MP3.';
  } finally {
    input.disabled = btn.disabled = false;
    session?.destroy?.();
  }
});

init();
