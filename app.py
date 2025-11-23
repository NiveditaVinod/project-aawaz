from flask import Flask, render_template, request, jsonify
import json

app = Flask(__name__)

# ------------------- LOAD MULTILINGUAL KNOWLEDGE BASE -------------------
with open("knowledge_base.json", "r", encoding="utf-8") as f:
    KB = json.load(f)


# ------------------- LANGUAGE DETECTION -------------------
def detect_language(text):
    t = text.lower()

    # ----------------- SCRIPT BASED DETECTION --------------------
    # Hindi (Devanagari script)
    if any("\u0900" <= ch <= "\u097f" for ch in t):
        return "hi"

    # Kannada script
    if any("\u0c80" <= ch <= "\u0cff" for ch in t):
        return "kn"

    # Malayalam script
    if any("\u0d00" <= ch <= "\u0d7f" for ch in t):
        return "ml"

    # ----------------- HINGLISH DETECTION -----------------------
    hinglish_keywords = [
        "kya", "kyu", "kyun",
        "hai", "hain", "nahi",
        "bukhar", "tap", "bimar",
        "garbhavati", "garbha",
        "pregnant mein", "fever mein",
        "kya karna", "karna chahiye",
        "chahiye", "chahie", "kaise", "kidhar"
    ]

    for word in hinglish_keywords:
        if word in t:
            return "hi"   # treat as Hindi

    # ----------------- DEFAULT ENGLISH --------------------------
    return "en"


# ------------------- ANSWER FINDER -------------------
def find_answer(question):
    lang = detect_language(question)     # auto detect language
    q = question.lower()

    best_item = None
    best_score = 0

    # Search ONLY in detected language database
    for item in KB.get(lang, []):
        score = 0
        for keyword in item["keywords"]:
            if keyword in q:
                score += 1

        if score > best_score:
            best_score = score
            best_item = item

    # If good match found
    if best_item:
        return best_item["answer"]

    # Strict language-specific fallback
    fallback = {
        "en": "Sorry, I don't have this information right now.",
        "hi": "क्षमा करें, मेरे पास यह जानकारी उपलब्ध नहीं है।",
        "kn": "ಕ್ಷಮಿಸಿ, ಈ ಮಾಹಿತಿಯನ್ನು ನಾನು ಕಂಡುಕೊಳ್ಳಲಿಲ್ಲ.",
        "ml": "ക്ഷമിക്കണം, ഈ വിവരങ്ങൾ ഇപ്പോൾ ലഭ്യമല്ല."
    }

    return fallback.get(lang, "No answer available.")


# ------------------- ROUTES -------------------
@app.route("/")
def home():
    return render_template("index.html")


@app.route("/ask", methods=["POST"])
def ask():
    data = request.get_json()
    question = data.get("question", "")
    answer = find_answer(question)
    return jsonify({"answer": answer})


# ------------------- RUN APP -------------------
if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)




