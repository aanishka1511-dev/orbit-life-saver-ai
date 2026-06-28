import { GoogleGenerativeAI } from "@google/generative-ai";

// Initialize the Gemini API client using your Google AI Studio API key
const genAI = new GoogleGenerativeAI(import.meta.env.VITE_GEMINI_API_KEY || "");

/**
 * Helper to call model with fallback list to avoid 503 High Demand / Unavailable errors
 */
async function callWithFallback(options, fn) {
  const models = ["gemini-2.5-flash", "gemini-1.5-flash"];
  let lastError = null;

  for (const modelName of models) {
    try {
      console.log(`[geminiService] Attempting with model: ${modelName}`);
      const model = genAI.getGenerativeModel({
        model: modelName,
        systemInstruction: options.systemInstruction,
      });
      return await fn(model);
    } catch (err) {
      console.error(`[geminiService] Model ${modelName} failed:`, err);
      lastError = err;
    }
  }
  throw lastError || new Error("All fallback models failed");
}

/**
 * 1. Parse Voice Input / Chaotic Text into structured JSON
 * @param {string} rawInput Speech transcript or raw notes
 * @returns {Promise<object>} Structured Task object matching the schema
 */
export async function parseVoiceTask(rawInput) {
  const systemInstruction = "You are a structured task parser. Extract properties according to the schema provided.";
  const prompt = `
    Current local time is: ${new Date().toISOString()}.
    Analyze the following user input and parse it into a structured task:
    "${rawInput}"
  `;

  return callWithFallback({ systemInstruction }, async (model) => {
    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            title: { type: "STRING" },
            deadline: { type: "STRING" },
            durationHours: { type: "NUMBER" },
            urgency: { type: "STRING", enum: ["Low", "Medium", "High"] },
            impact: { type: "STRING", enum: ["Low", "Medium", "High"] },
            effort: { type: "STRING", enum: ["Low", "Medium", "High"] },
            subtasks: {
              type: "ARRAY",
              items: { type: "STRING" }
            }
          },
          required: ["title", "deadline", "durationHours", "urgency", "impact", "effort", "subtasks"],
        },
      },
    });
    return JSON.parse(result.response.text());
  });
}

/**
 * 2. Streams a step-by-step focus block action plan
 * @param {object} task The target task details
 * @param {function} onChunkCallback Callback function executing on every text delta
 */
export async function streamActionPlan(task, onChunkCallback) {
  const systemInstruction = "You are a productivity focus coach. Generate step-by-step guides using markdown.";
  const prompt = `
    Generate a micro action plan for the task: "${task.title}".
    Estimated duration: ${task.durationHours || task.durationMinutes / 60 || 1} hours.
    Break this down into detailed, actionable focus intervals (e.g., 25-minute Pomodoro sections or structured intervals).
    Use markdown list elements. Explain what to do in the first 15 minutes to break starting inertia.
  `;

  return callWithFallback({ systemInstruction }, async (model) => {
    const result = await model.generateContentStream(prompt);
    for await (const chunk of result.stream) {
      const chunkText = chunk.text();
      onChunkCallback(chunkText);
    }
  });
}

/**
 * 3. Generate Deadline Escalation options & email templates
 * @param {object} task High risk task
 * @param {string} recipientName Name of recipient (e.g., Prof, Manager)
 * @returns {Promise<string>} Markdown text containing the email draft
 */
export async function generateMitigationEmail(task, recipientName = "Recipient") {
  const systemInstruction = "You write professional, polite, and persuasive communication drafts.";
  const prompt = `
    Draft an email requesting an extension for a task that is falling behind schedule.
    Task Title: "${task.title}"
    Original Deadline: ${task.deadline || task.dueDate}
    Send to: ${recipientName}
    Tone: Respectful, proactive, taking responsibility, proposing a specific new date.
    Output only the email Subject and Body. Use bracket placeholders like [My Name] for user details.
  `;

  return callWithFallback({ systemInstruction }, async (model) => {
    const result = await model.generateContent(prompt);
    return result.response.text();
  });
}

/**
 * 4. Generate Weekly Coaching Debrief
 * @param {object} stats Historical performance logs
 * @returns {Promise<string>} Markdown output of coaching suggestions
 */
export async function generateWeeklyDebrief(stats) {
  const systemInstruction = "You are an expert behavioural coach and productivity therapist.";
  const prompt = `
    Analyze the user's weekly performance statistics:
    - Tasks Completed: ${stats.completedTasks}
    - Tasks Missed/Delayed: ${stats.failedTasks}
    - Skipped Focus Blocks: ${stats.skippedFocusBlocksCount}
    - Streak History: ${JSON.stringify(stats.habitsLog)}

    Provide a supportive, analytical summary. Identify potential bottlenecks (e.g., cognitive fatigue, overestimating capacity, poor habit placement). Suggest 3 practical adjustments for next week.
  `;

  // Use gemini-2.5-pro or gemini-1.5-pro for better behavioral logic
  const models = ["gemini-2.5-pro", "gemini-1.5-pro", "gemini-2.5-flash", "gemini-1.5-flash"];
  let lastError = null;

  for (const modelName of models) {
    try {
      console.log(`[weeklyDebrief] Attempting with model: ${modelName}`);
      const model = genAI.getGenerativeModel({
        model: modelName,
        systemInstruction,
      });
      const result = await model.generateContent(prompt);
      return result.response.text();
    } catch (err) {
      console.error(`[weeklyDebrief] Model ${modelName} failed:`, err);
      lastError = err;
    }
  }
  throw lastError || new Error("All fallback models failed");
}