"use client";

import { useState } from "react";
import {
  Volume2,
  VolumeX,
  Play,
  Pause,
  RotateCcw,
  Bot,
  Sliders,
  Sparkles,
  MessageSquare,
  HelpCircle,
} from "lucide-react";
import { InterviewerPersona } from "../hooks/useTextToSpeech";

export interface ActiveDialogue {
  type: "question" | "followup";
  text: string;
  reaction?: string;
  focus?: string;
}

interface AIInterviewerCardProps {
  isSpeaking: boolean;
  isPaused: boolean;
  isSupported: boolean;
  persona: InterviewerPersona;
  rate: number;
  autoRead: boolean;
  interviewerRole?: string;
  activeDialogue?: ActiveDialogue | null;
  isThinking?: boolean;
  onSpeak: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onReplayFollowUp?: () => void;
  onToggleAutoRead: (val: boolean) => void;
  onPersonaChange: (persona: InterviewerPersona) => void;
  onRateChange: (rate: number) => void;
}

export default function AIInterviewerCard({
  isSpeaking,
  isPaused,
  isSupported,
  persona,
  rate,
  autoRead,
  interviewerRole = "Senior Technical Interviewer",
  activeDialogue,
  isThinking = false,
  onSpeak,
  onPause,
  onResume,
  onStop,
  onReplayFollowUp,
  onToggleAutoRead,
  onPersonaChange,
  onRateChange,
}: AIInterviewerCardProps) {
  const [showSettings, setShowSettings] = useState<boolean>(false);

  if (!isSupported) {
    return null;
  }

  const isFollowUpActive = activeDialogue?.type === "followup";

  return (
    <div
      className={`rounded-2xl border transition-all duration-300 ${
        isFollowUpActive
          ? "border-purple-200 bg-gradient-to-br from-purple-50/80 via-white to-indigo-50/60 shadow-xs"
          : "border-indigo-100 bg-gradient-to-br from-indigo-50/70 via-white to-purple-50/40 shadow-xs"
      } p-5`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Left: Avatar & Speaking status */}
        <div className="flex items-center gap-3.5">
          <div className="relative">
            {/* Avatar Circle */}
            <div
              className={`h-12 w-12 rounded-2xl flex items-center justify-center transition-all duration-300 ${
                isThinking
                  ? "bg-amber-500 text-white shadow-md shadow-amber-200 ring-4 ring-amber-100 animate-pulse"
                  : isSpeaking && !isPaused
                    ? isFollowUpActive
                      ? "bg-gradient-to-tr from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-200 ring-4 ring-purple-100"
                      : "bg-gradient-to-tr from-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-200 ring-4 ring-indigo-100"
                    : "bg-white text-indigo-600 border border-indigo-200"
              }`}
            >
              {isThinking ? (
                <Sparkles className="h-6 w-6 animate-spin" />
              ) : (
                <Bot className="h-6 w-6" />
              )}
            </div>

            {/* Live Speaking Indicator Pulse */}
            {isSpeaking && !isPaused && (
              <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
                <span
                  className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                    isFollowUpActive ? "bg-purple-400" : "bg-indigo-400"
                  }`}
                />
                <span
                  className={`relative inline-flex rounded-full h-3.5 w-3.5 border-2 border-white ${
                    isFollowUpActive ? "bg-purple-600" : "bg-indigo-600"
                  }`}
                />
              </span>
            )}
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-gray-900">
                AI Interviewer
              </h3>
              {isFollowUpActive ? (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 border border-purple-200 flex items-center gap-1">
                  <MessageSquare className="h-2.5 w-2.5" />
                  Follow-Up Probing
                </span>
              ) : (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-100/70 text-indigo-700">
                  Voice AI
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 mt-0.5">
              {isThinking ? (
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-600 animate-pulse">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Analyzing your answer with Gemini...</span>
                </div>
              ) : isSpeaking ? (
                isPaused ? (
                  <span className="text-xs font-semibold text-amber-600">
                    ⏸️ Voice Paused
                  </span>
                ) : (
                  <div className="flex items-center gap-1 text-xs font-semibold text-indigo-600">
                    {/* Animated audio bars */}
                    <span className="inline-block w-1 h-3 bg-indigo-600 rounded-full animate-bounce [animation-delay:-0.3s]" />
                    <span className="inline-block w-1 h-4 bg-indigo-600 rounded-full animate-bounce [animation-delay:-0.15s]" />
                    <span className="inline-block w-1 h-2 bg-indigo-600 rounded-full animate-bounce" />
                    <span className="ml-1">
                      {isFollowUpActive
                        ? "Asking Follow-Up Question..."
                        : "Reading Question..."}
                    </span>
                  </div>
                )
              ) : isFollowUpActive ? (
                <span className="text-xs font-medium text-purple-700 flex items-center gap-1">
                  🎙️ Waiting for your verbal response...
                </span>
              ) : (
                <span className="text-xs text-gray-500">{interviewerRole}</span>
              )}
            </div>
          </div>
        </div>

        {/* Right: Audio Action Controls & Settings */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Main Speech Action Button */}
          {!isSpeaking ? (
            isFollowUpActive && onReplayFollowUp ? (
              <button
                type="button"
                onClick={onReplayFollowUp}
                className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-purple-700 transition cursor-pointer"
                title="Replay interviewer follow-up"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Replay Follow-Up</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSpeak}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 transition cursor-pointer"
                title="Listen to question"
              >
                <Volume2 className="h-4 w-4" />
                <span>Read Question</span>
              </button>
            )
          ) : isPaused ? (
            <>
              <button
                type="button"
                onClick={onResume}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition cursor-pointer"
                title="Resume reading"
              >
                <Play className="h-4 w-4" />
                <span>Resume</span>
              </button>
              <button
                type="button"
                onClick={onStop}
                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition cursor-pointer"
                title="Stop reading"
              >
                <VolumeX className="h-4 w-4" />
                <span>Stop</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onPause}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 transition cursor-pointer"
                title="Pause reading"
              >
                <Pause className="h-4 w-4" />
                <span>Pause</span>
              </button>
              <button
                type="button"
                onClick={
                  isFollowUpActive && onReplayFollowUp
                    ? onReplayFollowUp
                    : onSpeak
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white p-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 transition cursor-pointer"
                title="Replay from start"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onStop}
                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white p-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                title="Stop reading"
              >
                <VolumeX className="h-4 w-4" />
              </button>
            </>
          )}

          {/* Settings Toggle Button */}
          <button
            type="button"
            onClick={() => setShowSettings((prev) => !prev)}
            className={`rounded-xl border p-2 text-xs font-semibold transition cursor-pointer ${
              showSettings
                ? "bg-indigo-50 border-indigo-200 text-indigo-600"
                : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
            }`}
            title="Interviewer Voice Settings"
          >
            <Sliders className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Spoken Follow-Up Dialogue Bubble */}
      {isFollowUpActive && activeDialogue && (
        <div className="mt-4 pt-4 border-t border-purple-100 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="rounded-xl bg-white/90 p-4 border border-purple-200 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-purple-800 uppercase tracking-wider flex items-center gap-1.5">
                <HelpCircle className="h-3.5 w-3.5 text-purple-600" />
                Interviewer Spoken Follow-Up
              </span>
              {activeDialogue.focus && (
                <span className="text-[10px] font-semibold bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full border border-purple-200">
                  Focus: {activeDialogue.focus}
                </span>
              )}
            </div>

            {activeDialogue.reaction && (
              <p className="text-xs italic text-gray-600 mb-2 border-l-2 border-purple-400 pl-2">
                &ldquo;{activeDialogue.reaction}&rdquo;
              </p>
            )}

            <p className="text-sm font-semibold text-gray-900 leading-relaxed">
              {activeDialogue.text}
            </p>
          </div>
        </div>
      )}

      {/* Expandable Voice Settings Drawer */}
      {showSettings && (
        <div className="mt-4 pt-4 border-t border-indigo-100/80 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs animate-in fade-in duration-150">
          {/* Persona Selection */}
          <div>
            <label className="font-semibold text-gray-700 block mb-1.5">
              Voice Persona
            </label>
            <select
              value={persona}
              onChange={(e) =>
                onPersonaChange(e.target.value as InterviewerPersona)
              }
              className="w-full rounded-lg border border-gray-200 bg-white py-1.5 px-2.5 text-xs text-gray-800 focus:outline-indigo-500"
            >
              <option value="female-pro">Professional Female</option>
              <option value="male-pro">Professional Male</option>
              <option value="default">System Default Voice</option>
            </select>
          </div>

          {/* Speed / Rate Selection */}
          <div>
            <label className="font-semibold text-gray-700 block mb-1.5">
              Speaking Rate ({rate}x)
            </label>
            <div className="flex items-center gap-1.5">
              {[0.85, 1.0, 1.15].map((speedVal) => (
                <button
                  key={speedVal}
                  type="button"
                  onClick={() => onRateChange(speedVal)}
                  className={`flex-1 py-1 rounded-md font-semibold text-[11px] transition cursor-pointer ${
                    rate === speedVal
                      ? "bg-indigo-600 text-white shadow-xs"
                      : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {speedVal === 1.0 ? "Normal" : `${speedVal}x`}
                </button>
              ))}
            </div>
          </div>

          {/* Auto-Read Toggle */}
          <div className="flex flex-col justify-end">
            <label className="flex items-center gap-2.5 cursor-pointer py-1">
              <input
                type="checkbox"
                checked={autoRead}
                onChange={(e) => onToggleAutoRead(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              />
              <span className="font-semibold text-gray-700 select-none">
                🔊 Auto-read questions
              </span>
            </label>
            <span className="text-[10px] text-gray-400">
              Plays automatically when question loads
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
