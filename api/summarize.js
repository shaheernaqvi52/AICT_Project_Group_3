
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

        const allowance = Number(req.body && req.body.allowance) || 0;
        const setAside = Number(req.body && req.body.setAside) || 0;
        const carriedOver = Number(req.body && req.body.carriedOver) || 0;
        const extraMoney = Number(req.body && req.body.extraMoney) || 0;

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

        let totalSpent = 0;
        const categoryTotals = {};

        safeExpenses.forEach(function (expense) {
            totalSpent = totalSpent + expense.amount;
            categoryTotals[expense.category] =
                (categoryTotals[expense.category] || 0) + expense.amount;
        });

        const topCategory = Object.keys(categoryTotals).sort(function (a, b) {
            return categoryTotals[b] - categoryTotals[a];
        })[0];

        const spendingData = {
             allowance: allowance,
            carriedOver: carriedOver,
            extraMoney: extraMoney,
            totalSpent: totalSpent,
            setAside: setAside,
            remaining: allowance + carriedOver + extraMoney - totalSpent - setAside,
            categoryTotals: categoryTotals,
            topCategory: topCategory
        };

        const prompt =
            `You are a helpful budgeting assistant for a student in Pakistan. ` +
            `All amounts are in PKR. Here are the expense records: ${JSON.stringify(safeExpenses)}. ` +
            `Here are the exact spending calculations already performed by JavaScript: ${JSON.stringify(spendingData)}. ` +
            `In these calculations, setAside is money the student moved into savings goals this cycle (a negative number means money was released back). It is savings, not spending, and remaining already accounts for it. ` +
            `carriedOver is unspent money from the previous cycle that was added to this cycle's budget; remaining already includes it. ` +
            `extraMoney is one-off money the student received during this cycle, such as a gift or side income; it was added to this cycle's budget and remaining already includes it. ` +
            `Use these provided calculations exactly. Do not recalculate, estimate, or change any totals or category amounts. ` +
            `The highest spending category is already identified. Do not choose a different one. ` +
            `Give a short, friendly and practical spending summary. ` +
            `Mention useful spending patterns based only on the provided data. ` +
            `Give practical budgeting suggestions based only on the provided data. ` +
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
                        maxOutputTokens: 1200,
                        responseMimeType: "application/json",
                        responseSchema: {
                            type: "OBJECT",
                            properties: {
                                summary: { type: "STRING" },
                                observations: {
                                    type: "ARRAY",
                                    items: { type: "STRING" }
                                },
                                suggestions: {
                                    type: "ARRAY",
                                    items: { type: "STRING" }
                                }
                            },
                            required: ["summary", "observations", "suggestions"]
                        }
                    }
                })
            });

            const data = await response.json();

            if (response.ok) {
                const candidate = data.candidates && data.candidates[0];
                const finishReason = candidate && candidate.finishReason;
                const generatedText = candidate &&
                    candidate.content &&
                    candidate.content.parts &&
                    candidate.content.parts[0] &&
                    candidate.content.parts[0].text;

                if (finishReason === "MAX_TOKENS") {
                    return res.status(502).json({
                        error: "Gemini response was cut off. Please try again."
                    });
                }

                if (!generatedText) {
                    return res.status(502).json({
                        error: "Gemini returned an empty response."
                    });
                }

                let result;

                try {
                    result = JSON.parse(generatedText);
                } catch (e) {
                    return res.status(502).json({
                        error: "Gemini returned invalid JSON. Please try again."
                    });
                }

                result.topCategory = topCategory;
                result.totalSpent = totalSpent;
                result.categoryTotals = categoryTotals;
                result.allowance = allowance;

                return res.status(200).json({
                    result: JSON.stringify(result)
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
