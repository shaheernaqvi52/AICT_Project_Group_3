const form = document.getElementById("setup-form");
const setupScreen=document.getElementById("setup-screen");
const dashboard=document.getElementById("dashboard");
const resetBtn=document.getElementById("reset-btn");
const expenseForm=document.getElementById("expense-form");
const demoBtn=document.getElementById("demo-btn");
const micBtn = document.getElementById("mic-btn");
const voiceStatus=document.getElementById("voice-status");
const SpeechRecognition=window.SpeechRecognition || window.webkitSpeechRecognition;
const langSelect=document.getElementById("voice-lang");
const categoryForm=document.getElementById("category-form");
const categoryStatus=document.getElementById("category-status");
const cancelEditBtn=document.getElementById("cancel-edit-btn");
const expenseSubmitBtn=document.getElementById("expense-submit-btn");
let editingExpenseId=null;
let categories=loadJSON("categories",["Food","Transport","Other"]);
let expenses=loadJSON("expenses",[]);
expenses = expenses.map(function(e){
    return { ...e, date: e.date || toDateString(new Date()),id:e.id||newID() };
});
const toggleBtn = document.getElementById("toggle-expenses");
const COLLAPSED_COUNT = 2;
let expensesExpanded = false;


function loadJSON(key, fallback){
    try {
        return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch (e) {
        return fallback;
    }
}

function populateCategories(){
    const select=document.getElementById("exp-category");
    const selected=select.value;
    select.innerHTML="";
    categories.forEach(function(category){
        const option=document.createElement("option");
        option.value=category;
        option.textContent=category;
        select.appendChild(option);
    });
    if(categories.includes(selected)){
        select.value=selected;
    }
}

function resetExpenseForm(){
    expenseForm.reset();
    editingExpenseId=null;
    expenseSubmitBtn.textContent="Add";
    cancelEditBtn.classList.add("hidden");
}

populateCategories();

function daysAgo(n){
    const d=new Date();
    d.setDate(d.getDate()-n);
    return toDateString(d)
}

demoBtn.addEventListener("click",function(){
    const tenDaysAgo=new Date();
    tenDaysAgo.setDate(tenDaysAgo.getDate()-10);
    const payday=Math.min(tenDaysAgo.getDate(),28);

    const settings={allowance:15000, payday: payday};
    expenses=[
        {amount:3500,category:"Food",note:"Groceries",date:daysAgo(9),id:newID()},
        {amount:2250,category:"Transport",note:"Bus ticket home",date:daysAgo(3),id:newID()},
        {amount:2000,category:"Other",note:"Registration fee for an event",date:daysAgo(4),id:newID()},
        {amount:1250,category:"Food",note:"Food from restaurant",date:daysAgo(6),id:newID()}
    ];

    localStorage.setItem("settings",JSON.stringify(settings));
    localStorage.setItem("expenses",JSON.stringify(expenses));
    showDashboard(settings);
});

function parseDateString(str){
    const [y,m,d]=str.split("-").map(Number);
    return new Date(y,m-1,d);
}

function cycleStartFor(date,payday){
    let start=paydayIn(date.getFullYear(),date.getMonth(),payday);
    if(start>date){
        start=paydayIn(date.getFullYear(),date.getMonth()-1,payday);
    }
    return start;
}

function renderHistory(settings){
    const box=document.getElementById("history-list");
    box.innerHTML="";

    const cycles={};
    expenses.forEach(function(e){
        const start=cycleStartFor(parseDateString(e.date),settings.payday);
        const key=toDateString(start);
        if (!cycles[key]){
            cycles[key]={start:start,spent:0,byCategory:{}};
        }
        cycles[key].spent = cycles[key].spent+e.amount;
        cycles[key].byCategory[e.category]=(cycles[key].byCategory[e.category]||0)+e.amount;
    });

    const keys=Object.keys(cycles).sort().reverse();
    if (keys.length===0){
        box.textContent="No history yet.";
        return;
    }

    const fmt={day:"numeric",month:"short"};
    keys.forEach(function(key){
        const c=cycles[key];
        const end=paydayIn(c.start.getFullYear(),c.start.getMonth()+1,settings.payday);
        end.setDate(end.getDate()-1);
        const label=c.start.toLocaleDateString("en-GB",fmt)+" - "+end.toLocaleDateString("en-GB",fmt);
        const diff=settings.allowance-c.spent;
        const result=diff>=0 ? "Saved PKR "+diff:"Over by PKR "+Math.abs(diff);
        const breakdown=Object.keys(c.byCategory).map(function(cat){
            return cat+" "+c.byCategory[cat];
        }).join(" . ");

        const card=document.createElement("div");
        card.className="history-card";
        const title=document.createElement("strong");
        title.textContent=label;
        const summary=document.createElement("span");
        summary.textContent="Spent PKR "+c.spent+" . "+result;
        const details=document.createElement("small");
        details.textContent=breakdown;
        card.appendChild(title);
        card.appendChild(summary);
        card.appendChild(details);
        box.appendChild(card);
    });
}

function categoryTotals(expenses){
    const totals={};
    expenses.forEach(function(e){
        totals[e.category]=(totals[e.category]||0)+e.amount;
    });
    return totals;
}

function renderCharts(cycleExpenses,settings){
    renderCategoryChart(cycleExpenses);
    renderTimeChart(cycleExpenses,settings);
}

function renderCategoryChart(cycleExpenses){
    const box=document.getElementById("category-chart");
    box.innerHTML="";
    const totals=categoryTotals(cycleExpenses);
    const names=Object.keys(totals).sort(function(a,b){
        return totals[b]-totals[a];
    });

    if (names.length===0){
        box.textContent="No expenses this cycle yet.";
        return;
    }

    const width=400;
    const rowH=44;
    const max=totals[names[0]];

    const svg=svgEl("svg",{
        viewBox:"0 0 "+width+" "+(names.length*rowH),
        role:"img",
        "aria-label":"Spending by category this cycle"
    });

    names.forEach(function(name,i){
        const barClass=i===0 ? "chart-bar chart-bar-top" : "chart-bar";
        const y=i*rowH;
        const barW=(totals[name]/max)*width;
        const label=svgEl("text",{x:0,y:y+16,class:"chart-label"});
        label.textContent=name;
        const value=svgEl("text",{x:width,y:y+16,"text-anchor":"end",class:"chart-value"});
        value.textContent="PKR "+totals[name];

        const track=svgEl("rect",{x:0,y:y+24,width:width,height:12,rx:6,class:"chart-track"});
        const bar=svgEl("rect",{x:0,y:y+24,width:barW,height:12,rx:6,class:barClass});

        svg.appendChild(label);
        svg.appendChild(value);
        svg.appendChild(track);
        svg.appendChild(bar);
    });

    box.appendChild(svg);
}
function renderTimeChart(cycleExpenses,settings){
    const box=document.getElementById("time-chart");
    box.innerHTML="";
    if (cycleExpenses.length===0){
        box.textContent="No expenses this cycle.";
        return;
    }
    const {today,start,next}=getCycle(settings.payday);
    const msPerDay=1000*60*60*24;
    const days=Math.round((next-start)/msPerDay);
    const todayIdx=Math.round((today-start)/msPerDay);
    const daily=new Array(todayIdx+1).fill(0);
    cycleExpenses.forEach(function(e){
        const idx=Math.round((parseDateString(e.date)-start)/msPerDay);
        if (idx>=0 && idx<=todayIdx){
            daily[idx]=daily[idx]+e.amount;
        }
    });

    const cumulative=[];
    let running=0;
    daily.forEach(function(amount){
        running=running+amount;
        cumulative.push(running);
    });

    const left=48, right=392,top=24,bottom=170;
    const rate=running/(todayIdx+1);
    const projected=running+rate*(days-1-todayIdx);
    const yMax=Math.max(settings.allowance,projected);
    const xAt=function(d){ return left+(d/(days-1))*(right-left);};
    const yAt=function(v){ return bottom-(v/yMax)*(bottom-top);};
    const svg=svgEl("svg",{
        viewBox:"0 0 400 210",
        role:"img",
        "aria-label":"Total spent each day this cycle compared with the allowance"
    });

    svg.appendChild(svgEl("line",{x1:left,y1:bottom,x2:right,y2:bottom,class:"chart-axis"}));
    const limitY=yAt(settings.allowance);
    svg.appendChild(svgEl("line",{x1:left,y1:limitY,x2:right,y2:limitY,class:"chart-limit"}));
    const limitLabel=svgEl("text",{x:left,y:limitY-6,class:"chart-value"});
    limitLabel.textContent="Allowance PKR "+settings.allowance;
    svg.appendChild(limitLabel);

    let points="";
    cumulative.forEach(function(v,d){
        points=points+xAt(d)+","+yAt(v)+" ";
    });
    svg.appendChild(svgEl("polyline",{points:points.trim(),class:"chart-line"}));
    if (todayIdx<days-1){
        svg.appendChild(svgEl("line",{
            x1:xAt(todayIdx),y1:yAt(running),
            x2:xAt(days-1),y2:yAt(projected),
            class:"chart-projection"
        }));

        const projLabel=svgEl("text",{x:(right+left)/2,y:192,"text-anchor":"middle",class:"chart-value"});
        projLabel.textContent="Dotted line: PKR "+Math.round(projected)+" by the end";
        svg.appendChild(projLabel);
    }
    svg.appendChild(svgEl("circle",{cx:xAt(todayIdx),cy:yAt(running),r:4,class:"chart-dot"}));
    const fmt={day:"numeric",month:"short"};
    const lastDay=new Date(next);
    lastDay.setDate(lastDay.getDate()-1);

    const startLabel=svgEl("text",{x:left,y:192,class:"chart-value"});
    startLabel.textContent=start.toLocaleDateString("en-GB",fmt);
    const endLabel=svgEl("text",{x:right,y:192,"text-anchor":"end",class:"chart-value"});
    endLabel.textContent=lastDay.toLocaleDateString("en-GB",fmt);
    svg.appendChild(startLabel);
    svg.appendChild(endLabel);
    box.appendChild(svg);
}


function getCycle(payday){
    const today = new Date();
    today.setHours(0,0,0,0);
    let start=paydayIn(today.getFullYear(),today.getMonth(),payday);
    if (start>today){
        start=paydayIn(today.getFullYear(),today.getMonth()-1,payday);
    }
    const next=paydayIn(start.getFullYear(),start.getMonth()+1,payday);
    return{today:today,start:start,next:next};
}

function newID(){
    return Date.now().toString(36)+Math.random().toString(36).slice(2,7);
}

function toDateString(d){
    const y=d.getFullYear();
    const m=String(d.getMonth()+1).padStart(2,"0");
    const day=String(d.getDate()).padStart(2,"0");
    return y+"-"+m+"-"+day;
}

function normalizeUrduDigits(str){
    const urduDigits="۰۱۲۳۴۵۶۷۸۹";
    return str.replace(/[۰-۹]/g, function (d){
        return String(urduDigits.indexOf(d));
    });
}
function parseExpense(text){
    const normalized=normalizeUrduDigits(text);
    const lower=normalized.toLowerCase().replace(/,/g,"");
    const match=lower.match(/\d+/);
    const amount=match ? Number(match[0]):null;
    const keywords={
        Food:["lunch", "dinner", "breakfast", "brunch", "supper", "meal", "food",
            "snack", "snacks", "canteen", "cafe", "cafeteria", "dhaba", "restaurant",
            "takeaway", "delivery", "foodpanda", "groceries", "grocery", "ration",

            // Pakistani / Desi dishes & street food
            "biryani", "pulao", "karahi", "handi", "nihari", "haleem", "paya",
            "korma", "qorma", "daal", "dal", "sabzi", "bhindi", "aloo", "palak",
            "paneer", "tikka", "boti", "kabab", "kebab", "seekh", "chapli",
            "sajji", "chargha", "broast", "shawarma", "roll", "paratha roll",
            "paratha", "anda paratha", "halwa puri", "puri", "chanay", "chana",
            "naan", "roti", "kulcha", "samosa", "pakora", "chaat", "dahi bhalla",
            "gol gappay", "pani puri", "bun kabab", "anday wala burger",

            // Fast food & baked goods
            "pizza", "burger", "zinger", "fries", "nuggets", "wings", "sandwich",
            "wrap", "pasta", "macaroni", "noodles", "chow mein", "soup", "momos",
            "dumplings", "steak", "taco", "loaded fries", "sub", "patty", "patties",
            "bakery", "cake", "pastry", "donut", "doughnut", "brownie", "cookie",
            "biscuit", "biscuits", "chips", "nimko", "chocolate", "mithai", "jalebi",
            "gulab jamun", "rasmalai", "kheer", "ice cream", "kulfi", "falooda",

            // Drinks & dairy
            "chai", "tea", "doodh patti", "karak", "coffee", "latte", "cappuccino",
            "espresso", "cold coffee", "juice", "shake", "milkshake", "smoothie",
            "lassi", "limca", "soda", "coke", "pepsi", "sprite", "7up", "water",
            "mineral water", "milk", "doodh", "yogurt", "dahi", "eggs", "anday", "bread",

            //urdu
            "کھانا", "بریانی", "کڑاہی", "چائے", "ناشتہ", "روٹی", "نان", "سموسہ", "پراٹھا", "شوارما", "پیزا", "برگر"
        ],

        Transport:[// Ride-hailing & delivery riders
            "uber", "indrive", "indriver", "yango", "careem", "bykea", "ride",
            "cab", "taxi", "captain", "driver", "fare", "kiraya",

            // Local & public transit
            "rickshaw", "auto", "chingchi", "qinqi", "bus", "metro", "metro bus",
            "speedo", "orange line", "orange train", "train", "daewoo", "faisal movers",
            "van", "wagon", "hiace", "coaster", "shuttle", "university bus", "point",
            "ticket", "pass", "metro card", "top up", "topup", "commute", "travel",

            // Personal vehicle, fuel & maintenance
            "fuel", "petrol", "diesel", "cng", "gas", "tank", "refuel", "pump",
            "pso", "shell", "total", "attock", "hascol", "bike", "motorbike",
            "motorcycle", "car", "gaari", "parking", "toll", "motorway", "challan",
            "puncture", "tyre", "tire", "oil change", "tuning", "mechanic", "service",

            //urdu
            "رکشہ", "بس", "میٹرو", "ٹیکسی", "پیٹرول", "بائیک", "کرایہ", "سفر"
        ]
    };
    const padded = " " + lower.replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ") + " ";

    let category="Other";
    for (const cat in keywords){
        const found=keywords[cat].some(function(word){
            return padded.includes(" " + word + " ");
        });
        if (found){
            category=cat;
            break;
        }
    }

    const note = normalized
        .replace(/\d+/, "")
        .replace(/\b(rupees|rs|pkr)\b/gi, "")
        .replace(/روپے/g, "")
        .replace(/[.,!?۔]/g, "")
        .replace(/\s+/g, " ")
        .trim();
    return{amount:amount, category:category,note:note};
}
async function smartParse(text){
    try{
        const r=await fetch("/api/categorize",{
            method:"POST",
            headers:{"content-type":"application/json"},
            body:JSON.stringify({text:text,categories:categories})
        });
        const data=await r.json();

        const jsonText=data.result.match(/\{[\s\S]*\}/)[0];
        const parsed=JSON.parse(jsonText);

        const okCategory=categories.includes(parsed.category);
        const okAmount=parsed.amount===null || typeof parsed.amount==="number";
        if (!okCategory || !okAmount){
            throw new Error("bad answer");
        }
        return parsed;
    }  catch (e){
        return parseExpense(text);
    }
}


function setPill(text,type){
    const pill=document.getElementById("status-pill");
    pill.textContent=text;
    pill.className="pill "+type;
} 

function showDashboard(settings){
    document.getElementById("show-allowance").textContent=settings.allowance;
    document.getElementById("show-payday").textContent=settings.payday;
    setupScreen.classList.add("hidden");
    dashboard.classList.remove("hidden");
    renderExpenses();
}

function renderExpenses(){
    const list=document.getElementById("expense-list");
    list.innerHTML="";

    const settings=loadJSON("settings",null);
    const {start,next}=getCycle(settings.payday);
    const startStr=toDateString(start);
    const nextStr=toDateString(next);
    const cycleExpenses=expenses.filter(function(e){
        return e.date >= startStr && e.date < nextStr;
    });

    let spent=0;
    cycleExpenses.forEach(function(e){
        spent=spent+e.amount;
    });


    const visible = expensesExpanded
        ? cycleExpenses
        : cycleExpenses.slice(-COLLAPSED_COUNT);

    visible.forEach(function (exp){
        const li=document.createElement("li");
        const details=document.createElement("span");
        details.textContent=exp.date + " . " + exp.category+": PKR "+exp.amount+" " +exp.note;
        const actions=document.createElement("div");
        actions.className="expense-actions";
        const editEntry=document.createElement("button");
        editEntry.textContent="Edit";
        editEntry.className="edit-btn";
        editEntry.addEventListener("click",function(){
            document.getElementById("exp-amount").value=exp.amount;
            document.getElementById("exp-category").value=exp.category;
            document.getElementById("exp-note").value=exp.note;
            editingExpenseId=exp.id;
            expenseSubmitBtn.textContent="Update";
            cancelEditBtn.classList.remove("hidden");
            expenseForm.scrollIntoView({behavior:"smooth",block:"center"});
        });
        const deleteEntry=document.createElement("button");
        deleteEntry.textContent="X";
        deleteEntry.className="delete-btn";
        deleteEntry.addEventListener("click",function(){
            expenses=expenses.filter(function(e){return e.id !== exp.id;});
            localStorage.setItem("expenses",JSON.stringify(expenses));
            if(editingExpenseId===exp.id){
                resetExpenseForm();
            }
            renderExpenses();
        });
        list.prepend(li);
        li.appendChild(details);
        actions.appendChild(editEntry);
        actions.appendChild(deleteEntry);
        li.appendChild(actions);
    });


    if (cycleExpenses.length > COLLAPSED_COUNT){
        toggleBtn.classList.remove("hidden");
        toggleBtn.textContent = expensesExpanded
            ? "Show less"
            : "Show all (" + cycleExpenses.length + ")";
    } else {
        toggleBtn.classList.add("hidden");
    }

    document.getElementById("show-spent").textContent=spent;
    const left=settings.allowance-spent;
    const leftEl=document.getElementById("show-left");

    if(left>=0){
        leftEl.classList.remove("over");
        leftEl.textContent="PKR "+left;
        document.getElementById("progress-fill").style.background="var(--peach)"
    }else{
        leftEl.classList.add("over");
        leftEl.textContent="Over by PKR "+Math.abs(left);
        document.getElementById("progress-fill").style.background="var(--danger)"
    }
    const percent=Math.min((spent/settings.allowance)*100,100);
    document.getElementById("progress-fill").style.width=percent+"%"

    renderPrediction(spent,left,settings);
    renderHistory(settings);
    renderCharts(cycleExpenses,settings);
}

function svgEl(name,attrs){
    const el=document.createElementNS("http://www.w3.org/2000/svg",name);
    for (const key in attrs){
        el.setAttribute(key,attrs[key]);
    }
    return el;
}

function paydayIn(year, month, payday){
    const lastDay = new Date(year, month + 1, 0).getDate();
    return new Date(year, month, Math.min(payday, lastDay));
}

function renderPrediction(spent,left,settings){
        const box=document.getElementById("prediction");

        if (spent===0){
            box.innerHTML=`
            <div class="prediction-empty">
                <img src="images/Peeking.png" alt="Budgie peeking" class="prediction-mascot">
                <div>
                    <strong>No expenses yet!</strong>
                    <p>Add your first expense and I'll help you keep track of your allowance.</p>
                </div>
            </div>`;
            setPill("Just Getting Started","good");
            return;
        }
        if (left===0){
            box.innerHTML="<p class='pred-headline'><strong>You've used up your allowance</strong> for this allowance cycle.</p>";
            setPill("Allowance used up","bad");
            return;
        }
        if(left<0){
            box.innerHTML=`
            <p class="pred-headline">You're over your allowance this cycle.</p>
            <div class="pred-stats">
                <div class="pred-stat">
                    <span class="pred-num">PKR ${Math.abs(left)}</span>
                    <span class="pred-label">Over budget</span>
                </div>
            </div>`;
            setPill("Over Budget","bad")
            return;
        }

        const { today ,start,next:nextPayday}=getCycle(settings.payday);

        const msPerDay=1000*60*60*24;
        const daysPassed=Math.round((today-start)/msPerDay)+1;
        const daysToPayday=Math.round((nextPayday-today)/msPerDay);

        const dailyRate=spent/daysPassed;
        const daysItLasts=Math.floor(left/dailyRate);
        const safeDaily=Math.floor(left/daysToPayday);

        if (daysItLasts>=daysToPayday){
            box.innerHTML=`
            <p class="pred-headline"><strong>You're on track!</strong> Your money will last until your next allowance.</p>
            <div class="pred-stats">
                <div class="pred-stat">
                    <span class="pred-num">PKR ${safeDaily}</span>
                    <span class="pred-label">You can spend per day</span>
                </div>
            </div>`;
            setPill("On track","good");
        } else{
            const runOut=new Date(today);
            runOut.setDate(today.getDate()+daysItLasts);
            const dateText=runOut.toLocaleDateString("en-GB",{day:"numeric",month:"long"});
            const daysShort=daysToPayday-daysItLasts;
            box.innerHTML=`
            <p class="pred-headline">At this pace you'll run out on <strong>${dateText}</strong></p>
            <div class="pred-stats">
                <div class="pred-stat">
                    <span class="pred-num">${daysShort} days</span>
                    <span class="pred-label">Before your next allowance</span>
                </div>
                <div class="pred-stat">
                    <span class="pred-num">PKR ${safeDaily}</span>
                    <span class="pred-label">Safe to spend per day</span>
                </div>
            </div>`;
            setPill("Running low","warn");

        }
    }
toggleBtn.addEventListener("click", function(){
    expensesExpanded = !expensesExpanded;
    renderExpenses();
});

    expenseForm.addEventListener("submit",function(event){
    event.preventDefault();

    const expense={
        amount: Number(document.getElementById("exp-amount").value),
        category: document.getElementById("exp-category").value,
        note: document.getElementById("exp-note").value,
        date: toDateString(new Date()),
        id:newID()
    };

    if(editingExpenseId){
        const oldExpense=expenses.find(function(e){return e.id===editingExpenseId;});
        expense.id=editingExpenseId;
        expense.date=oldExpense ? oldExpense.date:expense.date;
        expenses=expenses.map(function(e){
            return e.id===editingExpenseId ? expense:e;
        });
    }else{
        expenses.push(expense);
    }
    localStorage.setItem("expenses",JSON.stringify(expenses));
    resetExpenseForm();
    renderExpenses();
});

cancelEditBtn.addEventListener("click",function(){
    resetExpenseForm();
});

categoryForm.addEventListener("submit",function(event){
    event.preventDefault();
    const input=document.getElementById("new-category");
    const category=input.value.trim();
    if(!category){
        return;
    }
    const exists=categories.some(function(item){
        return item.toLowerCase()===category.toLowerCase();
    });
    if(exists){
        categoryStatus.textContent="This category already exists.";
        return;
    }
    categories.push(category);
    localStorage.setItem("categories",JSON.stringify(categories));
    populateCategories();
    document.getElementById("exp-category").value=category;
    input.value="";
    categoryStatus.textContent="Category added successfully!";
});

form.addEventListener("submit",function (event){
    event.preventDefault();

    const allowance = Number(document.getElementById("allowance").value);
    const payday=Number(document.getElementById("payday").value);

    const settings={allowance: allowance, payday: payday};
    localStorage.setItem("settings",JSON.stringify(settings));
    showDashboard(settings);
});

const saved=localStorage.getItem("settings");
if (saved){
    showDashboard(JSON.parse(saved));
}

resetBtn.addEventListener("click",function(){
    if(!confirm("Delete all your data? This can't be undone.")){
        return;
    }
    localStorage.removeItem("expenses");
    localStorage.removeItem("settings");
    localStorage.removeItem("categories");
    location.reload();
});

if(!SpeechRecognition){
    micBtn.classList.add("hidden");
    if(langSelect) langSelect.classList.add("hidden");
}else{
    const recognition = new SpeechRecognition();

    micBtn.addEventListener("click",function(){
        recognition.lang=langSelect ? langSelect.value :"en-US";
        voiceStatus.textContent= recognition.lang==="ur-PK" ? "سن رہا ہوں..." : "Listening...";
        recognition.start();
    });

    recognition.addEventListener("result",async function(event){
        const transcript=event.results[0][0].transcript;
        voiceStatus.textContent='Heard: "'+transcript+'". Working it out...';
        const parsed=await smartParse(transcript);
        if (parsed.amount !==null){
            document.getElementById("exp-amount").value=parsed.amount;
        }
        if(categories.includes(parsed.category)){
            document.getElementById("exp-category").value=parsed.category;
        }
        document.getElementById("exp-note").value=parsed.note;
        voiceStatus.textContent='Heard: "'+transcript+'". Check the fields and press Add.';
    });
    recognition.addEventListener("error",function(){
        voiceStatus.textContent="Couldn't hear that. Try again or type it.";
    });
}

const summarizeBtn = document.getElementById("summarize-btn");
const summaryStatus = document.getElementById("summary-status");
const summaryResult = document.getElementById("summary-result");

if (summarizeBtn && summaryStatus && summaryResult) {
    summarizeBtn.addEventListener("click", async function () {
        const settings = loadJSON("settings", null);

        if (!settings) {
            summaryStatus.textContent = "Please set up your allowance first.";
            summaryResult.innerHTML = "";
            return;
        }

        const { start, next } = getCycle(settings.payday);
        const startStr = toDateString(start);
        const nextStr = toDateString(next);
        const cycleExpenses = expenses.filter(function (e) {
            return e.date >= startStr && e.date < nextStr;
        });

        if (cycleExpenses.length === 0) {
            summaryStatus.textContent = "Add some expenses this cycle first!";
            summaryResult.innerHTML = "";
            return;
        }

        summarizeBtn.disabled = true;
        summaryStatus.textContent = "Budgie is analysing your expenses...";
        summaryResult.innerHTML = "";

        try {
            const response = await fetch("/api/summarize", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ expenses: cycleExpenses, allowance: settings.allowance })
            });

            const responseText = await response.text();
            let data;

            try {
                data = JSON.parse(responseText);
            } catch (e) {
                throw new Error("Server returned an invalid response: " + (responseText || "Empty response"));
            }

            if (!response.ok) {
                throw new Error(data.error || "Could not generate summary");
            }

            const result = JSON.parse(data.result);

            summaryStatus.textContent = "Your AI spending summary:";

            const summary = document.createElement("p");
            summary.textContent = result.summary;
            summaryResult.appendChild(summary);

            const category = document.createElement("p");
            category.textContent = "Highest spending category: " + result.topCategory;
            summaryResult.appendChild(category);

            const observationsHeading = document.createElement("h4");
            observationsHeading.textContent = "Spending Observations";
            summaryResult.appendChild(observationsHeading);

            result.observations.forEach(function (item) {
                const p = document.createElement("p");
                p.textContent = "• " + item;
                summaryResult.appendChild(p);
            });

            const suggestionsHeading = document.createElement("h4");
            suggestionsHeading.textContent = "Budgeting Suggestions";
            summaryResult.appendChild(suggestionsHeading);

            result.suggestions.forEach(function (item) {
                const p = document.createElement("p");
                p.textContent = "• " + item;
                summaryResult.appendChild(p);
            });

        } catch (error) {
            summaryStatus.textContent = "Sorry, something went wrong: " + error.message;
        } finally {
            summarizeBtn.disabled = false;
        }
    });
}

const exportBtn = document.getElementById("export-csv-btn");
const exportStatus = document.getElementById("export-status");

// Escape special characters so CSV opens correctly in Excel
function escapeCSV(value) {
    const text = String(value ?? "");
    return '"' + text.replace(/"/g, '""') + '"';
}

// Export all recorded expenses
if (exportBtn && exportStatus) {
    exportBtn.addEventListener("click", function () {

        // Check if there are expenses to export
        if (!expenses || expenses.length === 0) {
            exportStatus.textContent =
                "No expenses available to export. Add an expense first.";
            return;
        }

        try {
            // CSV headings
            const headers = [
                "Date",
                "Category",
                "Amount (PKR)",
                "Note"
            ];

            // Convert expenses into CSV rows
            const rows = expenses.map(function (expense) {
                return [
                    expense.date || "",
                    expense.category || "",
                    expense.amount ?? "",
                    expense.note || ""
                ];
            });

            // Create CSV content
            const csvContent = [headers, ...rows]
                .map(function (row) {
                    return row.map(escapeCSV).join(",");
                })
                .join("\r\n");

            // Create downloadable CSV file
            const blob = new Blob(
                ["\uFEFF" + csvContent],
                { type: "text/csv;charset=utf-8;" }
            );

            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");

            const today = new Date().toISOString().slice(0, 10);

            link.href = url;
            link.download = "budgie-expenses-" + today + ".csv";

            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            URL.revokeObjectURL(url);

            exportStatus.textContent =
                "Expenses exported successfully!";

        } catch (error) {
            console.error("CSV Export Error:", error);

            exportStatus.textContent =
                "Unable to export expenses. Please try again.";
        }
    });
}   