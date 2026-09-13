"use client";

import {
  useState,
  useEffect,
  useRef,
  useCallback,
  useSyncExternalStore,
} from "react";

export type InterviewerPersona = "female-pro" | "male-pro" | "default";

export interface UseTextToSpeechReturn {
  isSpeaking: boolean;
  isPaused: boolean;
  isSupported: boolean;
  voices: SpeechSynthesisVoice[];
  selectedVoice: SpeechSynthesisVoice | null;
  persona: InterviewerPersona;
  rate: number;
  speak: (text: string, onEnd?: () => void) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  setVoiceByURI: (uri: string) => void;
  setPersona: (persona: InterviewerPersona) => void;
  setRate: (rate: number) => void;
}

export function useTextToSpeech(): UseTextToSpeechReturn {
  const isSupported = useSyncExternalStore(
    () => () => {},
    () => typeof window !== "undefined" && "speechSynthesis" in window,
    () => false,
  );

  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] =
    useState<SpeechSynthesisVoice | null>(null);

  const [persona, setPersonaState] = useState<InterviewerPersona>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem(
          "interviewai_tts_persona",
        ) as InterviewerPersona | null;
        if (saved && ["female-pro", "male-pro", "default"].includes(saved)) {
          return saved;
        }
      } catch {
        // Ignore localStorage issues
      }
    }
    return "female-pro";
  });

  const [rate, setRateState] = useState<number>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("interviewai_tts_rate");
        if (saved) {
          const parsed = parseFloat(saved);
          if (!isNaN(parsed) && parsed >= 0.7 && parsed <= 1.5) {
            return parsed;
          }
        }
      } catch {
        // Ignore localStorage issues
      }
    }
    return 1.0;
  });

  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const onEndCallbackRef = useRef<(() => void) | null>(null);

  // Helper to find a suitable voice based on persona
  const pickVoiceForPersona = useCallback(
    (
      voiceList: SpeechSynthesisVoice[],
      targetPersona: InterviewerPersona,
    ): SpeechSynthesisVoice | null => {
      if (voiceList.length === 0) return null;

      const englishVoices = voiceList.filter((v) => v.lang.startsWith("en"));
      const searchPool = englishVoices.length > 0 ? englishVoices : voiceList;

      if (targetPersona === "female-pro") {
        const femaleKeywords = [
          "natural",
          "female",
          "jenny",
          "samantha",
          "victoria",
          "karen",
          "zira",
          "google us english",
        ];
        const match = searchPool.find((v) => {
          const name = v.name.toLowerCase();
          return femaleKeywords.some((k) => name.includes(k));
        });
        if (match) return match;
      } else if (targetPersona === "male-pro") {
        const maleKeywords = [
          "natural",
          "male",
          "guy",
          "daniel",
          "david",
          "alex",
          "george",
          "google uk english male",
        ];
        const match = searchPool.find((v) => {
          const name = v.name.toLowerCase();
          return maleKeywords.some((k) => name.includes(k));
        });
        if (match) return match;
      }

      // Default fallback
      const defaultVoice =
        searchPool.find((v) => v.default) || searchPool[0] || voiceList[0];
      return defaultVoice || null;
    },
    [],
  );

  // Load and listen for voices
  useEffect(() => {
    if (!isSupported) return;

    const updateVoices = () => {
      const available = window.speechSynthesis.getVoices();
      if (available.length > 0) {
        setVoices(available);
        const matched = pickVoiceForPersona(available, persona);
        setSelectedVoice(matched);
      }
    };

    window.speechSynthesis.addEventListener?.("voiceschanged", updateVoices);
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }

    // Initial check (deferred to prevent synchronous setState in effect body)
    const initialVoices = window.speechSynthesis.getVoices();
    if (initialVoices.length > 0) {
      const timer = setTimeout(() => {
        setVoices(initialVoices);
        const matched = pickVoiceForPersona(initialVoices, persona);
        setSelectedVoice(matched);
      }, 0);
      return () => {
        clearTimeout(timer);
        window.speechSynthesis.removeEventListener?.(
          "voiceschanged",
          updateVoices,
        );
      };
    }

    return () => {
      window.speechSynthesis.removeEventListener?.(
        "voiceschanged",
        updateVoices,
      );
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isSupported, persona, pickVoiceForPersona]);

  // Update selected voice when persona changes
  const setPersona = useCallback(
    (newPersona: InterviewerPersona) => {
      setPersonaState(newPersona);
      try {
        localStorage.setItem("interviewai_tts_persona", newPersona);
      } catch {
        // Ignore
      }
      if (voices.length > 0) {
        const matched = pickVoiceForPersona(voices, newPersona);
        setSelectedVoice(matched);
      }
    },
    [voices, pickVoiceForPersona],
  );

  const setVoiceByURI = useCallback(
    (uri: string) => {
      const found = voices.find((v) => v.voiceURI === uri);
      if (found) {
        setSelectedVoice(found);
      }
    },
    [voices],
  );

  const setRate = useCallback((newRate: number) => {
    const clamped = Math.max(0.7, Math.min(1.5, newRate));
    setRateState(clamped);
    try {
      localStorage.setItem("interviewai_tts_rate", clamped.toString());
    } catch {
      // Ignore
    }
  }, []);

  const stop = useCallback(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setIsPaused(false);
    onEndCallbackRef.current = null;
  }, []);

  const pause = useCallback(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (isSpeaking && !isPaused) {
      window.speechSynthesis.pause();
      setIsPaused(true);
    }
  }, [isSpeaking, isPaused]);

  const resume = useCallback(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (isSpeaking && isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
    }
  }, [isSpeaking, isPaused]);

  const speak = useCallback(
    (text: string, onEnd?: () => void) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window))
        return;
      if (!text || text.trim() === "") return;

      // Cancel ongoing speech
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text.trim());
      utteranceRef.current = utterance;
      onEndCallbackRef.current = onEnd || null;

      if (selectedVoice) {
        utterance.voice = selectedVoice;
      }
      utterance.rate = rate;
      utterance.pitch = 1.0;

      utterance.onstart = () => {
        setIsSpeaking(true);
        setIsPaused(false);
      };

      utterance.onend = () => {
        setIsSpeaking(false);
        setIsPaused(false);
        if (onEndCallbackRef.current) {
          onEndCallbackRef.current();
          onEndCallbackRef.current = null;
        }
      };

      utterance.onerror = (e) => {
        console.warn("SpeechSynthesis error:", e);
        setIsSpeaking(false);
        setIsPaused(false);
        onEndCallbackRef.current = null;
      };

      window.speechSynthesis.speak(utterance);
    },
    [selectedVoice, rate],
  );

  return {
    isSpeaking,
    isPaused,
    isSupported,
    voices,
    selectedVoice,
    persona,
    rate,
    speak,
    pause,
    resume,
    stop,
    setVoiceByURI,
    setPersona,
    setRate,
  };
}
