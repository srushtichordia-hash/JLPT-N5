let activeAudio: HTMLAudioElement | null = null;

function playTtsFallback(text: string): boolean {
  try {
    if (activeAudio) {
      activeAudio.pause();
      activeAudio = null;
    }
    const audio = new Audio(`/api/tts?q=${encodeURIComponent(text)}`);
    activeAudio = audio;
    void audio.play().catch(() => {});
    return true;
  } catch {
    return false;
  }
}

export function speakJapanese(text: string): boolean {
  const clean = text.trim();
  if (!clean || typeof window === 'undefined') return false;

  if (activeAudio) {
    activeAudio.pause();
    activeAudio = null;
  }

  const hasSpeech = 'speechSynthesis' in window;
  if (!hasSpeech) {
    return playTtsFallback(clean);
  }

  const voices = window.speechSynthesis.getVoices();
  const jaVoice = voices.find((v) => v.lang.toLowerCase().startsWith('ja'));

  // If no Japanese OS voice is installed (common on Windows), use /api/tts audio directly
  if (!jaVoice) {
    return playTtsFallback(clean);
  }

  try {
    window.speechSynthesis.cancel();
    window.speechSynthesis.resume();
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.voice = jaVoice;
    utterance.lang = jaVoice.lang || 'ja-JP';
    utterance.rate = 0.9;
    utterance.onerror = () => {
      playTtsFallback(clean);
    };
    window.setTimeout(() => {
      window.speechSynthesis.speak(utterance);
    }, 30);
    return true;
  } catch {
    return playTtsFallback(clean);
  }
}

export function playTimerChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.8);
  } catch {
    // AudioContext blocked or unavailable
  }
}
