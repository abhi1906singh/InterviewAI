import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { ai } from "@/app/lib/gemini";
import { ensureUser } from "@/app/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in." },
        { status: 401 }
      );
    }

    await ensureUser(userId);

    const {
      questionText,
      candidateAnswer,
      role = "Software Engineer",
      difficulty = "medium",
      conversationHistory = [],
    } = await req.json();

    if (!questionText || !candidateAnswer?.trim()) {
      return NextResponse.json(
        { error: "Missing questionText or candidateAnswer" },
        { status: 400 }
      );
    }

    const trimmedAnswer = candidateAnswer.trim().slice(0, 3000);

    // Build conversation context if multi-turn history exists
    const historyContext =
      Array.isArray(conversationHistory) && conversationHistory.length > 0
        ? `\nPrevious Conversation Turns:\n${conversationHistory
            .map(
              (turn: { speaker: string; text: string }) =>
                `${turn.speaker === "candidate" ? "Candidate" : "Interviewer"}: "${turn.text}"`
            )
            .join("\n")}\n`
        : "";

    const prompt = `
You are an expert technical interviewer and executive hiring manager conducting a live spoken mock interview.
The candidate has just spoken their answer aloud (transcribed from audio).

Role / Domain: ${role}
Difficulty Level: ${difficulty}
Main Interview Question: "${questionText}"
${historyContext}
Candidate's Latest Spoken Answer (Transcribed from STT):
"""
${trimmedAnswer}
"""

Your Objective:
Act like a real-life human interviewer in a technical/behavioral interview.
1. Provide a very brief, natural conversational reaction or acknowledgment (1 sentence, e.g. "I appreciate you walking through the caching strategy." or "That gives good context on the situation.").
2. Generate a sharp, realistic, conversational follow-up probing question (1 to 2 spoken sentences) that directly challenges the candidate to go deeper. Focus on real-world engineering aspects: trade-offs, quantifiable metrics (STAR result), edge cases, failure scenarios, or alternative designs.
3. If the candidate's answer is already exceptionally thorough and exhaustive with no meaningful gaps, set "shouldConclude": true; otherwise set "shouldConclude": false.

Return ONLY a valid JSON object with the exact schema below (no markdown formatting, no code blocks):
{
  "followUpQuestion": "A natural 1-2 sentence spoken follow-up question to probe the candidate further",
  "interviewerReaction": "A brief, 1 sentence conversational acknowledgement or comment",
  "shouldConclude": false,
  "probingFocus": "Short 2-4 word theme (e.g. Edge Cases, Scale & Latency, STAR Metrics, Architecture Trade-offs)"
}
`;

    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash-lite",
      contents: prompt,
    });

    let rawText = result.candidates?.[0]?.content?.parts?.[0]?.text || "";
    rawText = rawText.replace(/```json/g, "").replace(/```/g, "").trim();

    let followUpData = {
      followUpQuestion:
        "Could you elaborate on the key trade-offs you considered and what quantifiable metrics you used to measure success?",
      interviewerReaction: "Thank you for explaining your initial approach.",
      shouldConclude: false,
      probingFocus: "Metrics & Trade-offs",
    };

    try {
      const parsed = JSON.parse(rawText);
      followUpData = {
        followUpQuestion:
          parsed.followUpQuestion || followUpData.followUpQuestion,
        interviewerReaction:
          parsed.interviewerReaction || followUpData.interviewerReaction,
        shouldConclude: Boolean(parsed.shouldConclude),
        probingFocus: parsed.probingFocus || "Technical Deep Dive",
      };
    } catch (parseErr) {
      console.warn(
        "Failed to parse Gemini follow-up response JSON, falling back:",
        parseErr
      );
    }

    return NextResponse.json({
      success: true,
      ...followUpData,
    });
  } catch (error) {
    console.error("Interview follow-up route error:", error);
    return NextResponse.json(
      { error: "Failed to generate interviewer follow-up" },
      { status: 500 }
    );
  }
}

