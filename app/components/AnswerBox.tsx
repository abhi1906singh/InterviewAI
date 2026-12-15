"use client";

import { useState, KeyboardEvent, useEffect } from "react";
import {
  Mic,
  MicOff,
  Send,
  Trash2,
  HelpCircle,
  Loader2,
  SkipForward,
  Volume2,
  Sparkles,
  Bot,
} from "lucide-react";
import { useSpeechToText } from "../hooks/useSpeechToText";

export interface FollowUpState {
  question: string;
  reaction?: string;
  focus?: string;
  answer?: string;
}

interface AnswerBoxProps {
  onSubmit: (answer: string) => Promise<void>;
  onRequestFollowUp?: (candidateAnswer: string) => Promise<void>;
  onReplayFollowUp?: () => void;
  activeFollowUp?: FollowUpState | null;
  isGeneratingFollowUp?: boolean;
  onAskHint?: () => void;
  onSkip?: () => void;
  isLoading?: boolean;
  disabled?: boolean;
  questionId?: string;
  questionText?: string;
}

export default function AnswerBox({
  onSubmit,
  onRequestFollowUp,
  onReplayFollowUp,
  activeFollowUp,
  isGeneratingFollowUp = false,
  onAskHint,
  onSkip,
  isLoading = false,
  disabled = false,
  questionId,
}: AnswerBoxProps) {
  const [answer, setAnswer] = useState<string>("");
  const [followUpAnswer, setFollowUpAnswer] = useState<string>("");
  const [activeSpeechField, setActiveSpeechField] = useState<
    "initial" | "followup"
  >("initial");

  const {
    isListening,
    interimTranscript,
    isSupported,
    error: speechError,
    startListening,
    stopListening,
    resetTranscript,
    setTranscript,
  } = useSpeechToText({
    onTranscript: (updatedText) => {
      if (activeSpeechField === "initial") {
        setAnswer(updatedText);
      } else {
        setFollowUpAnswer(updatedText);
      }
    },
  });

  // Adjust state when questionId changes without cascading effect renders
  const [prevQuestionId, setPrevQuestionId] = useState(questionId);
  if (questionId !== prevQuestionId) {
    setPrevQuestionId(questionId);
    setAnswer("");
    setFollowUpAnswer("");
  }

  // Cleanup speech transcript on unmount
  useEffect(() => {
    return () => {
      resetTranscript();
    };
  }, [resetTranscript]);

  const handleToggleInitialMic = () => {
    if (isListening && activeSpeechField === "initial") {
      stopListening();
    } else {
      if (isListening) stopListening();
      setActiveSpeechField("initial");
      setTranscript(answer);
      startListening();
    }
  };

  const handleToggleFollowUpMic = () => {
    if (isListening && activeSpeechField === "followup") {
      stopListening();
    } else {
      if (isListening) stopListening();
      setActiveSpeechField("followup");
      setTranscript(followUpAnswer);
      startListening();
    }
  };

  const handleClear = () => {
    if (isListening) {
      stopListening();
    }
    setAnswer("");
    setFollowUpAnswer("");
    resetTranscript();
  };

  const handleRequestFollowUpClick = async () => {
    if (
      !answer.trim() ||
      isLoading ||
      disabled ||
      isGeneratingFollowUp ||
      !onRequestFollowUp
    )
      return;
    if (isListening) {
      stopListening();
    }
    await onRequestFollowUp(answer.trim());
  };

  const handleSubmit = async () => {
    if (!answer.trim() || isLoading || disabled) return;
    if (isListening) {
      stopListening();
    }

    let finalAnswerText = answer.trim();

    // If candidate completed a conversational follow-up turn, merge both for complete evaluation
    if (activeFollowUp?.question && followUpAnswer.trim()) {
      finalAnswerText = `[Initial Response]:
${answer.trim()}

[Interviewer Spoken Follow-Up]:
${activeFollowUp.question}

[Candidate Follow-Up Elaboration]:
${followUpAnswer.trim()}`;
    }

    await onSubmit(finalAnswerText);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const totalWords =
    (answer.trim() ? answer.trim().split(/\s+/).length : 0) +
    (followUpAnswer.trim() ? followUpAnswer.trim().split(/\s+/).length : 0);

  const canRequestFollowUp =
    Boolean(onRequestFollowUp) &&
    !activeFollowUp &&
    answer.trim().length >= 15 &&
    !isGeneratingFollowUp &&
    !isLoading;

  return (
    <div className="rounded-2xl border border-gray-200 bg-white shadow-xs overflow-hidden transition-all focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100">
      {/* Action Toolbar Header */}
      <div className="flex flex-wrap items-center justify-between border-b border-gray-100 bg-gray-50/70 px-4 py-3 gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {/* Main Voice Input Button */}
          {isSupported ? (
            <button
              type="button"
              onClick={handleToggleInitialMic}
              disabled={disabled || isLoading}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold shadow-xs transition-all cursor-pointer ${
                isListening && activeSpeechField === "initial"
                  ? "bg-rose-600 text-white animate-pulse shadow-rose-200"
                  : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 hover:border-gray-300"
              }`}
              title={
                isListening && activeSpeechField === "initial"
                  ? "Click to stop recording"
                  : "Click to speak your answer aloud (Audio to Text)"
              }
            >
              {isListening && activeSpeechField === "initial" ? (
                <>
                  <Mic className="h-4 w-4 animate-bounce" />
                  <span>Listening... (Click to stop)</span>
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4 text-indigo-600" />
                  <span>Voice Answer (STT)</span>
                </>
              )}
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs text-gray-400">
              <MicOff className="h-3.5 w-3.5" />
              Mic not supported on this browser
            </span>
          )}

          {isListening && activeSpeechField === "initial" && (
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200">
              <span className="h-2 w-2 rounded-full bg-rose-600 animate-ping" />
              Transcribing Audio
            </span>
          )}

          {/* Dynamic Follow-Up Request Button (STT -> Gemini -> TTS) */}
          {canRequestFollowUp && (
            <button
              type="button"
              onClick={handleRequestFollowUpClick}
              disabled={disabled || isLoading || isGeneratingFollowUp}
              className="inline-flex items-center gap-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 px-3 py-1.5 text-xs font-semibold shadow-xs transition cursor-pointer"
              title="Send your spoken/typed answer to Gemini to receive a spoken follow-up probing question"
            >
              <Sparkles className="h-3.5 w-3.5 text-purple-600" />
              <span>Interviewer Follow-Up (STT ➔ Gemini ➔ TTS)</span>
            </button>
          )}

          {isGeneratingFollowUp && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-medium bg-purple-50 text-purple-700 border border-purple-200">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-purple-600" />
              Generating Spoken Follow-up...
            </span>
          )}
        </div>

        {/* Word count, Hint & Skip */}
        <div className="flex items-center gap-3 text-xs text-gray-500">
          {onAskHint && (
            <button
              type="button"
              onClick={onAskHint}
              disabled={disabled || isLoading}
              className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 hover:text-amber-700 transition cursor-pointer"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              STAR Hint
            </button>
          )}

          {onSkip && (
            <button
              type="button"
              onClick={onSkip}
              disabled={disabled || isLoading}
              className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-gray-700 transition cursor-pointer"
            >
              <SkipForward className="h-3.5 w-3.5" />
              Skip
            </button>
          )}

          <span>{totalWords} words</span>
        </div>
      </div>

      {/* Main Answer Textarea Input */}
      <div className="relative p-4">
        {activeFollowUp && (
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">
              1. Your Initial Response:
            </span>
          </div>
        )}

        <textarea
          rows={activeFollowUp ? 4 : 6}
          value={answer}
          onChange={(e) => {
            const val = e.target.value;
            setAnswer(val);
            if (activeSpeechField === "initial") {
              setTranscript(val);
            }
          }}
          onKeyDown={handleKeyDown}
          disabled={disabled || isLoading}
          placeholder="Speak your answer using the 'Voice Answer (STT)' button above, or type your response using the STAR method (Situation, Task, Action, Result)..."
          className="w-full resize-none border-0 p-0 text-gray-900 placeholder:text-gray-400 focus:outline-hidden focus:ring-0 text-sm sm:text-base leading-relaxed"
        />

        {/* Live Interim Speech Preview for Initial Field */}
        {isListening &&
          activeSpeechField === "initial" &&
          interimTranscript && (
            <p className="mt-2 text-xs italic text-indigo-600 animate-pulse bg-indigo-50/50 p-2 rounded-lg">
              🎙️ Transcribing: {interimTranscript}
            </p>
          )}

        {speechError && activeSpeechField === "initial" && (
          <p className="mt-2 text-xs text-rose-600 bg-rose-50 p-2 rounded-lg">
            ⚠️ {speechError}
          </p>
        )}
      </div>

      {/* Active Follow-Up Section (Multi-Turn Dialogue) */}
      {activeFollowUp && (
        <div className="border-t border-purple-100 bg-purple-50/30 p-4 space-y-3 animate-in fade-in duration-200">
          <div className="rounded-xl bg-white p-4 border border-purple-200 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="rounded-lg bg-purple-100 p-1 text-purple-700">
                  <Bot className="h-4 w-4" />
                </div>
                <span className="text-xs font-bold text-purple-900">
                  Interviewer Spoken Follow-Up:
                </span>
              </div>

              {onReplayFollowUp && (
                <button
                  type="button"
                  onClick={onReplayFollowUp}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 px-2 py-1 rounded-lg border border-purple-200 transition cursor-pointer"
                >
                  <Volume2 className="h-3 w-3" />
                  <span>Listen (TTS)</span>
                </button>
              )}
            </div>

            {activeFollowUp.reaction && (
              <p className="text-xs italic text-gray-600 mb-1 border-l-2 border-purple-300 pl-2">
                &ldquo;{activeFollowUp.reaction}&rdquo;
              </p>
            )}

            <p className="text-sm font-semibold text-gray-900 leading-relaxed">
              {activeFollowUp.question}
            </p>
          </div>

          {/* Follow-Up Voice / Text Response Box */}
          <div className="rounded-xl border border-purple-200 bg-white p-3 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-gray-800">
                2. Your Follow-Up Elaboration:
              </span>

              {isSupported && (
                <button
                  type="button"
                  onClick={handleToggleFollowUpMic}
                  disabled={disabled || isLoading}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold shadow-xs transition cursor-pointer ${
                    isListening && activeSpeechField === "followup"
                      ? "bg-rose-600 text-white animate-pulse"
                      : "bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100"
                  }`}
                  title="Speak your follow-up response"
                >
                  <Mic className="h-3.5 w-3.5" />
                  <span>
                    {isListening && activeSpeechField === "followup"
                      ? "Listening to Follow-up..."
                      : "Voice Follow-Up (STT)"}
                  </span>
                </button>
              )}
            </div>

            <textarea
              rows={3}
              value={followUpAnswer}
              onChange={(e) => {
                const val = e.target.value;
                setFollowUpAnswer(val);
                if (activeSpeechField === "followup") {
                  setTranscript(val);
                }
              }}
              onKeyDown={handleKeyDown}
              disabled={disabled || isLoading}
              placeholder="Speak or type your follow-up answer addressing the interviewer's question..."
              className="w-full resize-none border-0 p-0 text-gray-900 placeholder:text-gray-400 focus:outline-hidden focus:ring-0 text-sm leading-relaxed"
            />

            {isListening &&
              activeSpeechField === "followup" &&
              interimTranscript && (
                <p className="mt-1 text-xs italic text-purple-600 animate-pulse bg-purple-50/50 p-1.5 rounded-md">
                  🎙️ Transcribing: {interimTranscript}
                </p>
              )}
          </div>
        </div>
      )}

      {/* Bottom Footer Controls */}
      <div className="flex items-center justify-between border-t border-gray-100 bg-gray-50/50 px-4 py-3">
        <button
          type="button"
          onClick={handleClear}
          disabled={(!answer && !followUpAnswer) || disabled || isLoading}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-rose-600 transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear
        </button>

        <div className="flex items-center gap-3">
          <span className="hidden sm:inline-block text-xs text-gray-400">
            Press{" "}
            <kbd className="rounded border bg-white px-1.5 py-0.5 text-[10px] font-semibold text-gray-600 shadow-xs">
              Ctrl
            </kbd>{" "}
            +{" "}
            <kbd className="rounded border bg-white px-1.5 py-0.5 text-[10px] font-semibold text-gray-600 shadow-xs">
              Enter
            </kbd>
          </span>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={!answer.trim() || disabled || isLoading}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Evaluating...</span>
              </>
            ) : (
              <>
                <span>
                  {activeFollowUp
                    ? "Submit Complete Interview Turn"
                    : "Submit Answer"}
                </span>
                <Send className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
