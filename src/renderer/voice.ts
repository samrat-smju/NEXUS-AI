export type VoiceLanguage = 'en-US' | 'bn-BD' | 'en-IN';

export type VoiceRecognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onresult: ((event: VoiceResultEvent) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};

export type VoiceResultEvent = {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
};

type VoiceWindow = Window & {
  SpeechRecognition?: new () => VoiceRecognition;
  webkitSpeechRecognition?: new () => VoiceRecognition;
};

export function createVoiceRecognition(
  language: VoiceLanguage,
  callbacks: {
    onTranscript: (transcript: string, isFinal: boolean) => void;
    onStart: () => void;
    onEnd: () => void;
    onError: (message: string) => void;
  }
): VoiceRecognition | null {
  if (typeof window === 'undefined') return null;
  const voiceWindow = window as VoiceWindow;
  const SpeechRecognitionConstructor = voiceWindow.SpeechRecognition ?? voiceWindow.webkitSpeechRecognition;
  if (!SpeechRecognitionConstructor) return null;

  const recognition = new SpeechRecognitionConstructor();
  recognition.lang = language;
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;
  recognition.onstart = callbacks.onStart;
  recognition.onend = callbacks.onEnd;
  recognition.onerror = (event) => {
    const error = event.error || 'unknown';
    const friendly: Record<string, string> = {
      'not-allowed': 'Microphone access was blocked. Allow microphone access for NEXUS AI in Windows settings.',
      'service-not-allowed': 'The speech recognition service is not available.',
      'no-speech': 'No speech was detected. Try again a little closer to the microphone.',
      'audio-capture': 'No microphone was found. Check your Windows input device.',
      network: 'The speech recognition service could not be reached. Check your internet connection.'
    };
    callbacks.onError(friendly[error] ?? `Voice recognition error: ${error}`);
  };
  recognition.onresult = (event) => {
    let transcript = '';
    let final = false;
    for (let index = event.resultIndex; index < event.results.length; index += 1) {
      const result = event.results[index];
      transcript += result[0]?.transcript ?? '';
      final = final || result.isFinal;
    }
    if (transcript.trim()) callbacks.onTranscript(transcript.trim(), final);
  };
  return recognition;
}

export function speakText(text: string, language: VoiceLanguage): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
    return false;
  }
  const cleanText = text.replace(/\s+/g, ' ').trim().slice(0, 5000);
  if (!cleanText) return false;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(cleanText);
  utterance.lang = language;
  utterance.rate = 1;
  utterance.pitch = 1;
  window.speechSynthesis.speak(utterance);
  return true;
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
