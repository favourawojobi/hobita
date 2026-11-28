import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const apiKey = process.env.ELEVENLABS_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "voice_not_configured", message: "ElevenLabs API key is not configured." },
        { status: 503 },
      );
    }

    const incoming = await request.formData();
    const audio = incoming.get("audio");

    if (!audio || !(audio instanceof Blob)) {
      return NextResponse.json(
        { error: "Audio file is required." },
        { status: 400 },
      );
    }

    if (audio.size < 400) {
      return NextResponse.json(
        { error: "Recording was too short. Please hold or speak a bit longer." },
        { status: 400 },
      );
    }

    const upstream = new FormData();
    upstream.append("file", audio, "recording.webm");
    upstream.append("model_id", "scribe_v1");

    const response = await fetch("https://api.elevenlabs.io/v1/speech-to-text", {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
      },
      body: upstream,
    });

    if (!response.ok) {
      const detail = await response.text();
      return NextResponse.json(
        {
          error: "transcription_failed",
          message: "Could not transcribe audio.",
          detail: detail.slice(0, 200),
        },
        { status: 502 },
      );
    }

    const data = (await response.json()) as { text?: string };
    const text = (data.text || "").trim();

    if (!text) {
      return NextResponse.json(
        { error: "empty_transcript", message: "No speech was detected in the recording." },
        { status: 422 },
      );
    }

    return NextResponse.json({ text });
  } catch (error) {
    return NextResponse.json(
      {
        error: "transcription_error",
        message: error instanceof Error ? error.message : "Transcription failed",
      },
      { status: 500 },
    );
  }
}
