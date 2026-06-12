export interface LlmOptions {
  systemInstruction?: string;
  contents: string;
  responseSchema?: any;
  temperature?: number;
}

/**
 * Routes the query to Groq exclusively.
 * Throws an error if Groq is not configured or fails, allowing the client-side/server-side fallbacks to execute smoothly.
 */
export async function queryLLM(options: LlmOptions): Promise<string> {
  const { systemInstruction = "", contents, responseSchema, temperature } = options;

  let groqKey = process.env.GROQ_API_KEY;
  if (groqKey) {
    groqKey = groqKey.replace(/['"]/g, "").trim();
    if (groqKey && !groqKey.includes("YOUR_") && !groqKey.includes("API_KEY")) {
      try {
        let fullPrompt = contents;
        if (responseSchema) {
          fullPrompt += `\n\nReturn your response as a valid JSON object matching this schema (do NOT wrap it in markdown code blocks or triple backticks):\n${JSON.stringify(responseSchema, null, 2)}`;
        }

        const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${groqKey}`
          },
          body: JSON.stringify({
            model: "llama-3.3-70b-versatile",
            messages: [
              { role: "system", content: systemInstruction },
              { role: "user", content: fullPrompt }
            ],
            response_format: responseSchema ? { type: "json_object" } : undefined,
            temperature: temperature !== undefined ? temperature : 0.2,
          })
        });

        if (!res.ok) {
          const errText = await res.text();
          throw new Error(`Groq API returned status ${res.status}: ${errText}`);
        }

        const data = await res.json();
        let text = data.choices?.[0]?.message?.content || "";
        // Clean markdown wraps if any
        text = text.replace(/^```json\s*/i, "").replace(/```$/, "").trim();
        if (text) {
          return text;
        }
      } catch (groqError: any) {
        console.error("Groq query failed. Reason:", groqError.message || groqError);
        throw groqError;
      }
    }
  }

  throw new Error("No active or functional Groq AI API configuration detected. Ensure GROQ_API_KEY is configured correctly in your Secrets / Env variables.");
}
