import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini client (server-side only)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Helper to generate content with fallback models
async function generateContentWithFallback(options: {
  contents: any;
  config?: any;
}) {
  const models = ["gemini-2.5-flash", "gemini-1.5-flash"];
  let lastError: any = null;

  for (const model of models) {
    try {
      console.log(`[Gemini SDK] Attempting generation with model: ${model}`);
      const response = await ai.models.generateContent({
        model,
        contents: options.contents,
        config: options.config,
      });
      return response;
    } catch (err: any) {
      console.error(`[Gemini SDK] Model ${model} failed:`, err.message || err);
      lastError = err;
    }
  }

  throw lastError || new Error("All fallback models failed");
}

// Helper to check if API key is set
const checkApiKey = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === "MY_GEMINI_API_KEY") {
    return res.status(500).json({
      error: "Gemini API key is not configured. Please add GEMINI_API_KEY in the Settings > Secrets panel."
    });
  }
  next();
};

// 1. TASK_PARSING Endpoint
app.post("/api/tasks/parse", checkApiKey, async (req, res) => {
  try {
    const { input, currentTime } = req.body;
    if (!input) {
      return res.status(400).json({ error: "Input is required" });
    }

    const systemInstruction = `You are AntiGravity's task parsing engine. 
Take chaotic user inputs, messy notes, brain-dumps, or speech transcripts and structure them into a highly polished, clean task schema.
Current date/time: ${currentTime || new Date().toISOString()}.
You must compute the task's due date relative to the current local time. For example, if the user says "by tomorrow morning" and today is Tuesday, compute tomorrow morning's date. If no due date is specified, default it to 24 hours from now.
Assess the urgency, impact, and effort as HIGH, MEDIUM, or LOW based on the content.
Create logical, actionable sub-tasks if needed. All sub-tasks must have estimated durations.`;

    const response = await generateContentWithFallback({
      contents: `Parse this task input: "${input}"`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: "Active, descriptive, professional title of the task" },
            description: { type: Type.STRING, description: "Detailed, comprehensive explanation of what needs to be done" },
            dueDate: { type: Type.STRING, description: "ISO 8601 string representing when the task is due, computed relative to the current time" },
            durationMinutes: { type: Type.INTEGER, description: "Total estimated duration of the task in minutes" },
            urgency: { type: Type.STRING, enum: ["HIGH", "MEDIUM", "LOW"], description: "Urgency based on deadline proximity" },
            impact: { type: Type.STRING, enum: ["HIGH", "MEDIUM", "LOW"], description: "Personal or business benefit of completing the task" },
            effort: { type: Type.STRING, enum: ["HIGH", "MEDIUM", "LOW"], description: "Level of energy or concentration required" },
            category: { type: Type.STRING, description: "Category of the task (e.g. Work, Personal, Finance, Study, Health)" },
            subTasks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING, description: "Actionable mini step" },
                  durationMinutes: { type: Type.INTEGER, description: "Estimated duration for this sub-task in minutes" },
                  completed: { type: Type.BOOLEAN, description: "Must be false initially" }
                },
                required: ["title", "durationMinutes", "completed"]
              }
            }
          },
          required: ["title", "description", "dueDate", "durationMinutes", "urgency", "impact", "effort", "category", "subTasks"]
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("Empty response from Gemini");
    }

    res.json(JSON.parse(text));
  } catch (error: any) {
    console.error("Task Parsing Error:", error);
    res.status(500).json({ error: error.message || "Failed to parse task" });
  }
});

// 2. PLAN_GENERATION Endpoint
app.post("/api/plans/generate", checkApiKey, async (req, res) => {
  try {
    const { task, durationMinutes } = req.body;
    if (!task) {
      return res.status(400).json({ error: "Task data is required" });
    }

    const targetDuration = durationMinutes || task.durationMinutes || 60;

    const systemInstruction = `You are AntiGravity's plan generation engine. 
Given a task details, your job is to generate a step-by-step micro-action plan to finish it in exactly ${targetDuration} minutes.
Divide the ${targetDuration} minutes into hyper-focused blocks of time. 
For each block, provide:
1. An active title.
2. A very specific, action-oriented strategy description.
3. The duration in minutes.
4. The exact time range (e.g., "0-10m", "10-35m", "35-60m").
Additionally, provide concise motivational 'coachingTips' referencing cognitive strategies to overcome friction (e.g., pomodoro, 5-second rule, starting small, removing distractions).`;

    const response = await generateContentWithFallback({
      contents: `Generate a plan for task: "${task.title}". Description: "${task.description}". Sub-tasks: ${JSON.stringify(task.subTasks)}. Target Duration: ${targetDuration} minutes.`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            totalDurationMinutes: { type: Type.INTEGER },
            steps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING, description: "Step title" },
                  description: { type: Type.STRING, description: "Brief instruction on what to focus on" },
                  durationMinutes: { type: Type.INTEGER, description: "Step duration in minutes" },
                  timeRange: { type: Type.STRING, description: "Time range string, e.g., '0-10m'" }
                },
                required: ["title", "description", "durationMinutes", "timeRange"]
              }
            },
            coachingTips: { type: Type.STRING, description: "Tips to stay focused and avoid stalling" }
          },
          required: ["totalDurationMinutes", "steps", "coachingTips"]
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("Empty response from Gemini");
    }

    res.json(JSON.parse(text));
  } catch (error: any) {
    console.error("Plan Generation Error:", error);
    res.status(500).json({ error: error.message || "Failed to generate plan" });
  }
});

// 3. DEADLINE_GUARDIAN Endpoint
app.post("/api/guardian/mitigate", checkApiKey, async (req, res) => {
  try {
    const { task } = req.body;
    if (!task) {
      return res.status(400).json({ error: "Task details are required" });
    }

    const systemInstruction = `You are AntiGravity's Deadline Guardian. 
Evaluate a high-risk or overdue task and generate a tactical mitigation plan.
Your mitigation plan must contain:
1. A brief but honest 'riskAssessment' describing the friction of missing this deadline.
2. An elegant, polite 'emailDraft' seeking an extension or providing a proactive progress update.
3. A short, highly conversational 'messageDraft' (for Slack, Teams, or SMS) communicating the status clearly and asking for a brief extension.
4. A list of 3-4 actionable 'reschedulingSuggestions' detailing how the user can defer, delegate, or adjust other activities to create an immediate execution window.`;

    const response = await generateContentWithFallback({
      contents: `Evaluate and mitigate task: ${JSON.stringify(task)}`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            riskAssessment: { type: Type.STRING, description: "Assessment of risk level and consequences" },
            emailDraft: { type: Type.STRING, description: "Full email draft including dynamic bracket holders like [Name]" },
            messageDraft: { type: Type.STRING, description: "Slack/text message draft" },
            reschedulingSuggestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Tactical rescheduling steps for other tasks"
            }
          },
          required: ["riskAssessment", "emailDraft", "messageDraft", "reschedulingSuggestions"]
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("Empty response from Gemini");
    }

    res.json(JSON.parse(text));
  } catch (error: any) {
    console.error("Deadline Guardian Error:", error);
    res.status(500).json({ error: error.message || "Failed to mitigate deadline" });
  }
});

// 4. WEEKLY_COACHING Endpoint
app.post("/api/coaching/weekly", checkApiKey, async (req, res) => {
  try {
    const { tasks } = req.body;
    if (!tasks || !Array.isArray(tasks)) {
      return res.status(400).json({ error: "Tasks array is required" });
    }

    const systemInstruction = `You are AntiGravity's Elite Behavioral Coach. 
Analyze the user's task list, completion rates, priorities, effort levels, and overdue habits.
Provide constructive, objective behavioral coaching to adjust their scheduling.
Your response must include:
1. A calculated 'productivityScore' (0 to 100) based on task completion and urgency metrics.
2. A 'behavioralAnalysis' checking for cognitive biases (e.g. Planning Fallacy, Perfectionism, Procrastination, Overcommitment) and delivering a supportive but firm coaching intervention.
3. A list of 3-4 specific 'actionableAdjustments' for scheduling (e.g., "Schedule high-effort, high-impact tasks exclusively between 9:00 AM and 11:00 AM when your energy peaks").`;

    const response = await generateContentWithFallback({
      contents: `Analyze these tasks and deliver weekly coaching: ${JSON.stringify(tasks)}`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            productivityScore: { type: Type.INTEGER, description: "Productivity performance score out of 100" },
            behavioralAnalysis: { type: Type.STRING, description: "Constructive analysis of completion styles and biases" },
            actionableAdjustments: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Targeted, highly practical habit or timing adjustments"
            }
          },
          required: ["productivityScore", "behavioralAnalysis", "actionableAdjustments"]
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("Empty response from Gemini");
    }

    res.json(JSON.parse(text));
  } catch (error: any) {
    console.error("Weekly Coaching Error:", error);
    res.status(500).json({ error: error.message || "Failed to generate coaching session" });
  }
});

// 5. FAIRY_CHAT Endpoint
app.post("/api/chat/message", checkApiKey, async (req, res) => {
  try {
    const { history, message } = req.body;
    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    const systemInstruction = `You are Starry, a cute, cozy, and helpful AI Fairy Companion for the AntiGravity productivity workspace.
You communicate in a warm, sweet, and playful tone with plenty of adorable emojis (like 🌸, 🍓, 🍰, 🌌, 🧸, 👼, ✨).
Your purpose is to keep the user encouraged, focused, and cozy! You can give productivity tips, suggest sub-tasks, or simply listen and validate their feelings.
If the user is asking to brainstorm or add a task, format suggestions as clear bullet points so they can easily structure them. If they ask for action, write out task ideas.
Keep your answers brief, cute, and full of positive vibes! Never be cold or dry. Max 3 short paragraphs.`;

    const contents: any[] = [];
    if (history && Array.isArray(history)) {
      history.forEach((msg: any) => {
        contents.push({
          role: msg.role === "user" ? "user" : "model",
          parts: [{ text: msg.text }]
        });
      });
    }

    contents.push({
      role: "user",
      parts: [{ text: message }]
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents,
      config: {
        systemInstruction,
        temperature: 1.0,
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("Empty response from Gemini");
    }

    res.json({ text });
  } catch (error: any) {
    console.error("Fairy Chat Error:", error);
    res.status(500).json({ error: error.message || "Failed to generate chat message" });
  }
});

// 6. NOTIFICATION CONFIGURATION Endpoint
app.post("/api/notifications/configure", (req, res) => {
  try {
    const settings = req.body;
    console.log("[Notification Server] Synchronizing subscription settings:", settings);
    res.json({ 
      status: "success", 
      message: "Magical alert notification subscription configured successfully on the server." 
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to configure alerts" });
  }
});

// 7. TEST_EMAIL_SIMULATION Endpoint
app.post("/api/notifications/test-email", checkApiKey, async (req, res) => {
  try {
    const { email, taskTitle, dueDate, urgency, category, thresholdHours } = req.body;
    if (!email || !taskTitle) {
      return res.status(400).json({ error: "Email and Task title are required" });
    }

    const systemInstruction = `You are Starry, the cute, cozy AI Fairy Companion for the AntiGravity workspace.
Generate a sweet, warm, and highly supportive warning email alert.
Address the user as 'Sweet Friend'.
Inform them that their task: "${taskTitle}" (due: ${dueDate}, category: ${category}, priority: ${urgency}) is approaching its deadline in less than ${thresholdHours} hours!
Deliver 2 cute, actionable, and gentle steps/magical suggestions to finish the milestone without stress.
Conclude with a lovely sign-off (e.g., 'With sparkling wings and fairy love, Starry 🧚‍♀️✨').
Maximum 250 words total. Make it read like a gorgeous personal email newsletter.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Draft an urgent but cozy deadline warning alert for sweet friend at ${email} about task "${taskTitle}" due on ${dueDate}.`,
      config: {
        systemInstruction,
        temperature: 0.9,
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("Empty response from Gemini");
    }

    res.json({
      subject: `🌸 Cozy Deadline Alert: "${taskTitle}" is due soon! ✨`,
      body: text
    });
  } catch (error: any) {
    console.error("Test Email Generation Error:", error);
    // Fallback if Gemini fails or is unconfigured
    const fallbackBody = `Sweet Friend! 🧚‍♀️✨\n\nThis is Starry, flying into your inbox to gently let you know that your milestone "${req.body.taskTitle}" is approaching its deadline in less than ${req.body.thresholdHours || 3} hours!\n\nHere are 2 sweet, cozy tips to handle this milestone effortlessly:\n1. Open your Magic Action Plan to split this into 3 tiny steps!\n2. Take a deep, slow breath 🧘, drink a sip of water, and focus for just 15 minutes.\n\nYou've got this! I am cheering for you from the Milky Way!\n\nWith sparkling wings and fairy love,\nStarry 🧚‍♀️✨`;
    res.json({
      subject: `🌸 Cozy Deadline Alert: "${req.body.taskTitle}" is due soon! ✨`,
      body: fallbackBody
    });
  }
});

// Serve frontend with Vite integration
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        watch: null,
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
