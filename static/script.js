// ---------- CHAT UTILITIES ----------
const chatWindow = document.getElementById("chat-window");
const questionInput = document.getElementById("question");
const askBtn = document.getElementById("ask-btn");
const micBtn = document.getElementById("mic-btn");
const typingIndicator = document.getElementById("typing-indicator");
const popupContainer = document.getElementById("popup-container");

function appendMessage(sender, text) {
  const div = document.createElement("div");
  div.className = "message " + sender;
  div.textContent = text;
  chatWindow.appendChild(div);
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

function showTyping() {
  typingIndicator.classList.remove("hidden");
}

function hideTyping() {
  typingIndicator.classList.add("hidden");
}

// ---------- LANGUAGE DETECTION FOR SPEECH ----------
function detectLangForSpeech(text) {
  text = text || "";
  const t = text.toLowerCase();

  // Script checking
  if (/[ऀ-ॿ]/.test(text)) return "hi-IN"; // Hindi
  if (/[ಀ-೿]/.test(text)) return "kn-IN"; // Kannada
  if (/[ഀ-ൿ]/.test(text)) return "ml-IN"; // Malayalam

  // Hinglish heuristic
  const hinglishWords = ["kya", "nahi", "bukhar", "chahiye", "kaise"];
  if (hinglishWords.some((w) => t.includes(w))) return "hi-IN";

  return "en-IN";
}

// ---------- SEND MESSAGE ----------
async function sendMessage(questionText) {
  let q = questionText || questionInput.value.trim();
  if (!q) return;

  appendMessage("user", q);
  questionInput.value = "";

  showTyping();

  try {
    const res = await fetch("/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: q })
    });

    const data = await res.json();
    hideTyping();

    const answer = data.answer || "Sorry, I could not understand.";
    appendMessage("bot", answer);
    speakText(answer);
  } catch (err) {
    hideTyping();
    appendMessage("bot", "Network error. Please try again.");
    console.error(err);
  }
}

// Button + Enter handlers
askBtn.addEventListener("click", () => sendMessage());
questionInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

// ---------- TOPIC BUTTONS ----------
document.querySelectorAll(".topic-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const q = btn.getAttribute("data-question");
    if (q) {
      questionInput.value = q;
      sendMessage(q);
    }
  });
});

// ---------- VOICE INPUT ----------
function record() {
  if (!("webkitSpeechRecognition" in window)) {
    alert("Speech recognition not supported in this browser.");
    return;
  }

  const rec = new webkitSpeechRecognition();
  rec.lang = "en-IN"; // works okay for Hinglish / English prompts
  rec.interimResults = false;
  rec.maxAlternatives = 1;

  rec.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    questionInput.value = transcript;
  };

  rec.start();
}

micBtn.addEventListener("click", record);

// ---------- VOICE OUTPUT ----------
function speakText(text) {
  if (!("speechSynthesis" in window)) return;

  const lang = detectLangForSpeech(text);
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = lang;
  window.speechSynthesis.speak(utter);
}

// ---------- DAILY REMINDER POPUPS ----------
const reminderMessages = [
  {
    title: "Iron Tablet Reminder 💊",
    body: "Have you taken your iron / folic acid tablet today? It helps prevent anemia in pregnancy."
  },
  {
    title: "Hydration Check 💧",
    body: "Drink a glass of clean water. Staying hydrated helps reduce dizziness and headaches."
  },
  {
    title: "Movement Reminder 🚶‍♀️",
    body: "If your doctor allows, do a few minutes of light walking or stretching."
  },
  {
    title: "Rest & Mental Health 😴",
    body: "Short rest breaks and calm breathing can reduce stress for you and your baby."
  }
];

function showPopup(messageObj) {
  const card = document.createElement("div");
  card.className = "popup-card";

  const close = document.createElement("span");
  close.className = "popup-close";
  close.textContent = "×";
  close.onclick = () => popupContainer.removeChild(card);

  const title = document.createElement("div");
  title.className = "popup-title";
  title.textContent = messageObj.title;

  const body = document.createElement("div");
  body.textContent = messageObj.body;

  card.appendChild(close);
  card.appendChild(title);
  card.appendChild(body);
  popupContainer.appendChild(card);

  // Auto-dismiss after 9 seconds
  setTimeout(() => {
    if (popupContainer.contains(card)) {
      popupContainer.removeChild(card);
    }
  }, 9000);
}

// Rotate through reminders every ~25 seconds
let reminderIndex = 0;
function startReminders() {
  showPopup(reminderMessages[reminderIndex]);
  reminderIndex = (reminderIndex + 1) % reminderMessages.length;
  setInterval(() => {
    showPopup(reminderMessages[reminderIndex]);
    reminderIndex = (reminderIndex + 1) % reminderMessages.length;
  }, 25000);
}

// ---------- INITIAL GREETING ----------
function initChat() {
  appendMessage(
    "bot",
    "Namaste 👋 I am Aawaz. You can ask me about pregnancy danger signs, fever, nutrition, checkups or newborn care in English, Hindi, Kannada or Malayalam."
  );
  startReminders();
}

window.addEventListener("load", initChat);


