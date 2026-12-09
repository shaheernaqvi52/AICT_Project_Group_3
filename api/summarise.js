module.exports = async function (req, res) {
    try {
        if (req.method !== "POST") {
            return res.status(405).json({ error: "Method not allowed" });
        }

        if (!process.env.GEMINI_API_KEY) {
            return res.status(500).json({ error: "GEMINI_API_KEY is missing on server" });
        }

        const expenses = Array.isArray(req.body && req.body.expenses)
            ? req.body.expenses.slice(0, 100)
            : [];

        if (expenses.length === 0) {
            return res.status(400).json({ error: "No expenses provided" });
        }

        const safeExpenses = expenses.map(function (expense) {
            return {
                amount: Number(expense.amount) || 0,
                category: String(expense.category || "Other").slice(0, 50),
                note: String(expense.note || "").slice(0, 100),
                date: String(expense.date || "").slice(0, 30)
            };
        });

        const prompt =
            `You are a helpful budgeting assistant for a student in Pakistan. ` +
            `Analyse these expenses, which are in PKR: ${JSON.stringify(safeExpenses)}. ` +
            `Give a short, friendly and practical spending summary. ` +
            `Identify the highest spending category and useful spending patterns. ` +
            `Give suggestions based only on the provided data. ` +
            `Do not invent missing information or judge the student. ` +
            `Return your response in simple English as valid JSON.`;

        const models = ["gemini-3.5-flash-lite", "gemini-4-hydrogen"];

        for (const model of models) {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`;

            const response = await fetch(url, {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }],
                    generationConfig: {
                        temperature: 0.3,
                        maxOutputTokens: 500,
                        responseMimeType: "application/json",
                        responseSchema: {
                            type: "OBJECT",
                            properties: {
                                summary: { type: "STRING" },
                                topCategory: { type: "STRING" },
                                observations: {
                                    type: "ARRAY",
                                    items: { type: "STRING" }
                                },
                                suggestions: {
                                    type: "ARRAY",
                                    items: { type: "STRING" }
                                }
                            },
                            required: ["summary", "topCategory", "observations", "suggestions"]
                        }
                    }
                })
            });

            const data = await response.json();

            if (response.ok && data.candidates?.[0]?.content?.parts?.[0]?.text) {
                return res.status(200).json({
                    result: data.candidates[0].content.parts[0].text
                });
            }

            if (response.status !== 429) {
                return res.status(response.status).json({
                    error: (data.error && data.error.message) || "Gemini API error"
                });
            }
        }

        return res.status(429).json({ error: "All free Gemini models rate-limited" });
    } catch (e) {
        console.error("summarize error:", e);
        return res.status(500).json({ error: e.message || "failed" });
    }
};
