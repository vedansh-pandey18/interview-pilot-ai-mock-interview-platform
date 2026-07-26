const GATEWAY = "https://ai.gateway.lovable.dev/v1/chat/completions";

export type GatewayMessage = { role: "system" | "user" | "assistant"; content: string };

async function callGateway(messages: GatewayMessage[], jsonMode: boolean): Promise<string> {
  const key = process.env.LOVABLE_API_KEY;
  if (!key) throw new Error("AI is not configured yet. Please try again later.");

  const res = await fetch(GATEWAY, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Lovable-API-Key": key,
      "X-Lovable-AIG-SDK": "fetch",
    },
    body: JSON.stringify({
      model: "google/gemini-3.6-flash",
      messages,
      ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
    }),
  });

  if (res.status === 429)
    throw new Error("Too many requests right now — please wait a moment and retry.");
  if (res.status === 402)
    throw new Error("AI credits are exhausted. Please add credits to continue.");
  if (!res.ok) throw new Error(`AI request failed (${res.status}).`);

  const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
  return data.choices?.[0]?.message?.content ?? "";
}

export async function callGatewayText(messages: GatewayMessage[]): Promise<string> {
  const text = (await callGateway(messages, false)).trim();
  if (!text) throw new Error("The interviewer had nothing to say. Please try again.");
  return text;
}

export async function callGatewayJson<T>(messages: GatewayMessage[]): Promise<T> {
  const raw = await callGateway(messages, true);
  const cleaned = raw
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();
  return JSON.parse(cleaned) as T;
}