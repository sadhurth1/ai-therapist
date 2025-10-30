import { NextRequest, NextResponse } from "next/server";

const BACKEND_API_URL = process.env.BACKEND_API_URL || "http://localhost:3001";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ sessionId: string }> } 
) {
  try {
    const { sessionId } = await context.params; 
    const body = await req.json();
    const { message } = body;

    console.log(`Sending message to session ${sessionId}:`, message);

    const authHeader = req.headers.get("Authorization");

    if (!authHeader) {
      return NextResponse.json(
        { error: "Authorization header is required" },
        { status: 401 }
      );
    }

    const response = await fetch(
      `${BACKEND_API_URL}/chat/sessions/${sessionId}/messages`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: authHeader,
        },
        body: JSON.stringify({ message }),
      }
    );

    const contentType = response.headers.get("content-type") || "";
    const textBody = await response.text();

    if (!response.ok) {
      const errorBody =
        contentType.includes("application/json") && textBody
          ? JSON.parse(textBody)
          : { error: textBody };
      console.error("Failed to send message(heres the error?):", errorBody);
      return NextResponse.json(
        { error: errorBody.error || "Failed to send message" },
        { status: response.status }
      );
    }

   /* const data =
      contentType.includes("application/json") && textBody
        ? JSON.parse(textBody)
        : { html: textBody };

    console.log("Message sent successfully:", data);
    return NextResponse.json(data);*/
    const data = await response.json();
    console.log("Message sent successfully:", data);
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error sending message:", error);
    return NextResponse.json(
      { error: "Failed to send message" },
      { status: 500 }
    );
  }
}

