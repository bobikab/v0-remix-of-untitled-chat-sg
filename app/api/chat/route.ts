import { NextResponse } from "next/server"
import { generateText } from "ai"
import { openai } from "@ai-sdk/openai"

export async function POST(req: Request) {
  try {
    const { message } = await req.json()

    const { text } = await generateText({
      model: openai("gpt-5"),
      prompt: message,
      system: "You are a helpful assistant.",
    })

    return NextResponse.json({ reply: text })
  } catch (error: any) {
    console.error(error)
    return NextResponse.json({ error: error.message || "Something went wrong" }, { status: 500 })
  }
}
