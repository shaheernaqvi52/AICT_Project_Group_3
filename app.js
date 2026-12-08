const form = document.getElementById("setup-form");
const setupScreen = document.getElementById("setup-screen");
const dashboard = document.getElementById("dashboard");
const resetBtn = document.getElementById("reset-btn");
const expenseForm = document.getElementById("expense-form");
const demoBtn = document.getElementById("demo-btn");
const micBtn = document.getElementById("mic-btn");
const voiceStatus = document.getElementById("voice-status");
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const langSelect = document.getElementById("voice-lang");

let expenses = JSON.parse(localStorage.getItem("expenses")) || [];
let categories = JSON.parse(localStorage.getItem("categories")) || ["Food", "Transport", "Other"];
let editingIndex = null;

// Preserve categories used by existing expenses.
expenses.forEach(function (exp) {
    if (exp.category && !categories.includes(exp.category)) {
        categories.push(exp.category);
    }
});

// Save custom categories.
function saveCategories() {
    localStorage.setItem("categories", JSON.stringify(categories));
}

// Populate the expense category dropdown.
function populateCategories() {
    const select = document.getElementById("exp-category");

    if (!select) return;

    const currentValue = select.value;
    select.innerHTML = "";

    categories.forEach(function (category) {
        const option = document.createElement("option");
        option.value = category;
        option.textContent = category;
        select.appendChild(option);
    });

    if (categories.includes(currentValue)) {
        select.value = currentValue;
    }
}

// Reset the expense form after adding or cancelling an edit.
function resetExpenseForm() {
    expenseForm.reset();
    editingIndex = null;

    const submitButton = document.getElementById("expense-submit-btn");
    const cancelButton = document.getElementById("cancel-edit-btn");

    if (submitButton) {
        submitButton.textContent = "Add Expense";
    }

    if (cancelButton) {
        cancelButton.classList.add("hidden");
    }
}

// Demo data button.
demoBtn.addEventListener("click", function () {
    const tenDaysAgo = new Date();
    tenDaysAgo.setDate(tenDaysAgo.getDate() - 10);

    const payday = Math.min(tenDaysAgo.getDate(), 28);

    const settings = {
        allowance: 15000,
        payday: payday
    };

    expenses = [
        { amount: 3500, category: "Food", note: "Groceries" },
        { amount: 2250, category: "Transport", note: "Bus ticket home" },
        { amount: 2000, category: "Other", note: "Registration fee for an event" },
        { amount: 1250, category: "Food", note: "Food from restaurant" }
    ];

    localStorage.setItem("settings", JSON.stringify(settings));
    localStorage.setItem("expenses", JSON.stringify(expenses));

    showDashboard(settings);
});

// Convert Urdu numbers into English numbers.
function normalizeUrduDigits(str) {
    const urduDigits = "۰۱۲۳۴۵۶۷۸۹";

    return str.replace(/[۰-۹]/g, function (d) {
        return String(urduDigits.indexOf(d));
    });
}

// Basic expense parser.
function parseExpense(text) {
    const normalized = normalizeUrduDigits(text);
    const lower = normalized.toLowerCase().replace(/,/g, "");

    const match = lower.match(/\d+/);
    const amount = match ? Number(match[0]) : null;

    const keywords = {
        Food: [
            "lunch", "dinner", "breakfast", "brunch", "supper", "meal", "food",
            "snack", "snacks", "canteen", "cafe", "cafeteria", "dhaba", "restaurant",
            "takeaway", "delivery", "foodpanda", "groceries", "grocery", "ration",

            // Pakistani / Desi dishes and street food
            "biryani", "pulao", "karahi", "handi", "nihari", "haleem", "paya",
            "korma", "qorma", "daal", "dal", "sabzi", "bhindi", "aloo", "palak",
            "paneer", "tikka", "boti", "kabab", "kebab", "seekh", "chapli",
            "sajji", "chargha", "broast", "shawarma", "roll", "paratha roll",
            "paratha", "anda paratha", "halwa puri", "puri", "chanay", "chana",
            "naan", "roti", "kulcha", "samosa", "pakora", "chaat", "dahi bhalla",
            "gol gappay", "pani puri", "bun kabab", "anday wala burger",

            // Fast food and baked goods
            "pizza", "burger", "zinger", "fries", "nuggets", "wings", "sandwich",
            "wrap", "pasta", "macaroni", "noodles", "chow mein", "soup", "momos",
            "dumplings", "steak", "taco", "loaded fries", "sub", "patty", "patties",
            "bakery", "cake", "pastry", "donut", "doughnut", "brownie", "cookie",
            "biscuit", "biscuits", "chips", "nimko", "chocolate", "mithai", "jalebi",
            "gulab jamun", "rasmalai", "kheer", "ice cream", "kulfi", "falooda",

            // Drinks and dairy
            "chai", "tea", "doodh patti", "karak", "coffee", "latte", "cappuccino",
            "espresso", "cold coffee", "juice", "shake", "milkshake", "smoothie",
            "lassi", "limca", "soda", "coke", "pepsi", "sprite", "7up", "water",
            "mineral water", "milk", "doodh", "yogurt", "dahi", "eggs", "anday", "bread",

            // Urdu
            "کھانا", "بریانی", "کڑاہی", "چائے", "ناشتہ", "روٹی", "نان",
            "سموسہ", "پراٹھا", "شوارما", "پیزا", "برگر"
        ],

        Transport: [
            // Ride-hailing
            "uber", "indrive", "indriver", "yango", "careem", "bykea", "ride",
            "cab", "taxi", "captain", "driver", "fare", "kiraya",

            // Public transport
            "rickshaw", "auto", "chingchi", "qinqi", "bus", "metro", "metro bus",
            "speedo", "orange line", "orange train", "train", "daewoo", "faisal movers",
            "van", "wagon", "hiace", "coaster", "shuttle", "university bus", "point",
            "ticket", "pass", "metro card", "top up", "topup", "commute", "travel",

            // Personal vehicles and fuel
            "fuel", "petrol", "diesel", "cng", "gas", "tank", "refuel", "pump",
            "pso", "shell", "total", "attock", "hascol", "bike", "motorbike",
            "motorcycle", "car", "gaari", "parking", "toll", "motorway", "challan",
            "puncture", "tyre", "tire", "oil change", "tuning", "mechanic", "service",

            // Urdu
            "رکشہ", "بس", "میٹرو", "ٹیکسی", "پیٹرول", "بائیک", "کرایہ", "سفر"
        ]
    };

    let category = "Other";

    for (const cat in keywords) {
        const found = keywords[cat].some(function (word) {
            return lower.includes(word);
        });

        if (found) {
            category = cat;
        }
    }

    const note = normalized
        .replace(/\d+/, "")
        .replace(/\b(rupees|rs|pkr)\b/gi, "")
        .replace(/روپے/g, "")
        .replace(/[.,!?۔]/g, "")
        .replace(/\s+/g, " ")
        .trim();

    return {
        amount: amount,
        category: category,
        note: note
    };
}

// AI expense parser.
async function smartParse(text) {
    try {
        const r = await fetch("/api/categorize", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ text: text })
        });

        const data = await r.json();
        const jsonText = data.result.match(/\{[\s\S]*\}/)[0];
        const parsed = JSON.parse(jsonText);

        const okCategory = categories.includes(parsed.category);
        const okAmount = parsed.amount === null || typeof parsed.amount === "number";

        if (!okCategory || !okAmount) {
            throw new Error("Bad answer");
        }

        return parsed;

    } catch (e) {
        return parseExpense(text);
    }
}

// Update status pill.
function setPill(text, type) {
    const pill = document.getElementById("status-pill");

    pill.textContent = text;
    pill.className = "pill " + type;
}

// Show dashboard.
function showDashboard(settings) {
    populateCategories();

    document.getElementById("show-allowance").textContent = settings.allowance;
    document.getElementById("show-payday").textContent = settings.payday;

    setupScreen.classList.add("hidden");
    dashboard.classList.remove("hidden");

    renderExpenses();
}

// Display expenses.
function renderExpenses() {
    const list = document.getElementById("expense-list");
    list.innerHTML = "";

    let spent = 0;

    expenses.forEach(function (exp, index) {
        const amount = Number(exp.amount) || 0;
        spent += amount;

        const li = document.createElement("li");

        const description = document.createElement("span");
        description.textContent =
            exp.category + ": PKR " + amount + " " + (exp.note || "");

        const actions = document.createElement("div");
        actions.className = "expense-actions";

        // Edit button.
        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.textContent = "Edit";
        editButton.className = "edit-btn";

        editButton.addEventListener("click", function () {
            document.getElementById("exp-amount").value = exp.amount;

            populateCategories();

            document.getElementById("exp-category").value = exp.category;
            document.getElementById("exp-note").value = exp.note || "";

            editingIndex = index;

            const submitButton = document.getElementById("expense-submit-btn");
            const cancelButton = document.getElementById("cancel-edit-btn");

            if (submitButton) {
                submitButton.textContent = "Save Changes";
            }

            if (cancelButton) {
                cancelButton.classList.remove("hidden");
            }

            document.getElementById("exp-amount").focus();
        });

        // Delete button.
        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-btn";

        deleteButton.addEventListener("click", function () {
            if (editingIndex === index) {
                resetExpenseForm();
            } else if (editingIndex !== null && editingIndex > index) {
                editingIndex--;
            }

            expenses.splice(index, 1);

            localStorage.setItem("expenses", JSON.stringify(expenses));

            renderExpenses();
        });

        actions.appendChild(editButton);
        actions.appendChild(deleteButton);

        li.appendChild(description);
        li.appendChild(actions);

        list.appendChild(li);
    });

    const settings = JSON.parse(localStorage.getItem("settings"));

    if (!settings) return;

    document.getElementById("show-spent").textContent = spent;

    const left = settings.allowance - spent;
    const leftEl = document.getElementById("show-left");

    if (left >= 0) {
        leftEl.classList.remove("over");
        leftEl.textContent = "PKR " + left;

        document.getElementById("progress-fill").style.background = "var(--peach)";

    } else {
        leftEl.classList.add("over");
        leftEl.textContent = "Over by PKR " + Math.abs(left);

        document.getElementById("progress-fill").style.background = "var(--danger)";
    }

    const percent = settings.allowance > 0
        ? Math.min((spent / settings.allowance) * 100, 100)
        : 0;

    document.getElementById("progress-fill").style.width = percent + "%";

    renderPrediction(spent, left, settings);
}

// Budget prediction.
function renderPrediction(spent, left, settings) {
    const box = document.getElementById("prediction");

    if (spent === 0) {
        box.textContent = "Add an expense to see your prediction.";
        setPill("Just getting started", "good");
        return;
    }

    if (left === 0) {
        box.textContent = "You've used up your allowance for this allowance cycle.";
        setPill("Allowance used up", "bad");
        return;
    }

    if (left < 0) {
        box.textContent =
            "You've gone PKR " + Math.abs(left) + " over your allowance this cycle.";

        setPill("Over Budget", "bad");
        return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let start = new Date(
        today.getFullYear(),
        today.getMonth(),
        settings.payday
    );

    if (start > today) {
        start = new Date(
            today.getFullYear(),
            today.getMonth() - 1,
            settings.payday
        );
    }

    const nextPayday = new Date(
        start.getFullYear(),
        start.getMonth() + 1,
        settings.payday
    );

    const msPerDay = 1000 * 60 * 60 * 24;

    const daysPassed = Math.round((today - start) / msPerDay) + 1;
    const daysToPayday = Math.max(
        1,
        Math.round((nextPayday - today) / msPerDay)
    );

    const dailyRate = spent / daysPassed;
    const daysItLasts = Math.floor(left / dailyRate);
    const safeDaily = Math.floor(left / daysToPayday);

    if (daysItLasts >= daysToPayday) {
        box.textContent =
            "You're on Track! Your money will last until your next allowance. " +
            "You can spend: PKR " + safeDaily + " each day.";

        setPill("On track", "good");

    } else {
        const runOut = new Date(today);
        runOut.setDate(today.getDate() + daysItLasts);

        const dateText = runOut.toLocaleDateString("en-GB", {
            day: "numeric",
            month: "long"
        });

        box.textContent =
            "At this pace you'll run out on " + dateText +
            ", " + (daysToPayday - daysItLasts) +
            " days before your next allowance. " +
            "Spend under PKR " + safeDaily + " per day to make it last.";

        setPill("Running low", "warn");
    }
}

// Add or edit an expense.
expenseForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const expense = {
        amount: Number(document.getElementById("exp-amount").value),
        category: document.getElementById("exp-category").value,
        note: document.getElementById("exp-note").value.trim()
    };

    if (editingIndex !== null) {
        expenses[editingIndex] = expense;
    } else {
        expenses.push(expense);
    }

    localStorage.setItem("expenses", JSON.stringify(expenses));

    resetExpenseForm();
    renderExpenses();
});

// Cancel editing.
const cancelEditButton = document.getElementById("cancel-edit-btn");

if (cancelEditButton) {
    cancelEditButton.addEventListener("click", resetExpenseForm);
}

// Add custom categories.
const categoryForm = document.getElementById("category-form");

if (categoryForm) {
    categoryForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const input = document.getElementById("new-category");
        const status = document.getElementById("category-status");

        const category = input.value.trim();

        if (!category) {
            status.textContent = "Please enter a category name.";
            return;
        }

        const duplicate = categories.some(function (existing) {
            return existing.toLowerCase() === category.toLowerCase();
        });

        if (duplicate) {
            status.textContent = "That category already exists.";
            return;
        }

        categories.push(category);

        saveCategories();
        populateCategories();

        document.getElementById("exp-category").value = category;

        input.value = "";
        status.textContent = '"' + category + '" added.';
    });
}

// Setup form.
form.addEventListener("submit", function (event) {
    event.preventDefault();

    const allowance = Number(document.getElementById("allowance").value);
    const payday = Number(document.getElementById("payday").value);

    const settings = {
        allowance: allowance,
        payday: payday
    };

    localStorage.setItem("settings", JSON.stringify(settings));

    showDashboard(settings);
});

// Load saved settings.
const saved = localStorage.getItem("settings");

if (saved) {
    showDashboard(JSON.parse(saved));
}

// Reset all data.
resetBtn.addEventListener("click", function () {
    localStorage.removeItem("expenses");
    localStorage.removeItem("settings");
    localStorage.removeItem("categories");

    location.reload();
});

// Voice input.
if (!SpeechRecognition) {
    micBtn.classList.add("hidden");

    if (langSelect) {
        langSelect.classList.add("hidden");
    }

} else {
    const recognition = new SpeechRecognition();

    micBtn.addEventListener("click", function () {
        recognition.lang = langSelect ? langSelect.value : "en-PK";

        voiceStatus.textContent =
            recognition.lang === "ur-PK"
                ? "سن رہا ہوں..."
                : "Listening...";

        recognition.start();
    });

    recognition.addEventListener("result", async function (event) {
        const transcript = event.results[0][0].transcript;

        voiceStatus.textContent =
            'Heard: "' + transcript + '". Working it out...';

        const parsed = await smartParse(transcript);

        if (parsed.amount !== null) {
            document.getElementById("exp-amount").value = parsed.amount;
        }

        document.getElementById("exp-category").value =
            categories.includes(parsed.category)
                ? parsed.category
                : "Other";

        document.getElementById("exp-note").value = parsed.note;

        voiceStatus.textContent =
            'Heard: "' + transcript + '". Check the fields and press Add.';
    });

    recognition.addEventListener("error", function () {
        voiceStatus.textContent = "Couldn't hear that. Try again or type it.";
    });
}