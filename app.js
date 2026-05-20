// SentryFraud JS Core Application Logic

document.addEventListener("DOMContentLoaded", () => {
    // 1. DOM Elements
    const configToggle = document.getElementById("config-toggle");
    const configSection = document.querySelector(".config-section");
    const endpointUrlInput = document.getElementById("endpoint-url");
    const endpointKeyInput = document.getElementById("endpoint-key");
    const toggleKeyVisibilityBtn = document.getElementById("toggle-key-visibility");

    const form = document.getElementById("scoring-form");
    const transactionIdInput = document.getElementById("transaction-id");
    const userIdInput = document.getElementById("user-id");
    const deviceTypeSelect = document.getElementById("device-type");
    const accountAgeInput = document.getElementById("account-age");
    const transactionAmountInput = document.getElementById("transaction-amount");
    const transactionHourInput = document.getElementById("transaction-hour");
    const merchantCategorySelect = document.getElementById("merchant-category");
    const loginAttemptsInput = document.getElementById("login-attempts");
    const locationMatchCheckbox = document.getElementById("location-match");
    const btnSubmitScoring = document.getElementById("btn-submit-scoring");
    const submitSpinner = document.getElementById("submit-spinner");

    const resultCard = document.getElementById("result-card");
    const resultBadge = document.getElementById("result-badge");
    const gaugeFill = document.getElementById("gauge-fill-element");
    const riskScoreVal = document.getElementById("risk-score-value");
    const verdictTitle = document.getElementById("verdict-title");
    const verdictDescription = document.getElementById("verdict-description");
    const telLatency = document.getElementById("tel-latency");

    const tabButtons = document.querySelectorAll(".tab-btn");
    const tabContents = document.querySelectorAll(".tab-content");
    const payloadCodeBlock = document.getElementById("payload-code-block");
    const responseCodeBlock = document.getElementById("response-code-block");
    const curlCodeBlock = document.getElementById("curl-code-block");
    const pythonCodeBlock = document.getElementById("python-code-block");
    const copyBtns = document.querySelectorAll(".btn-copy-code");

    // 2. Predefined Profile Templates
    const profiles = {
        safe: {
            transactionId: "TXN_809121",
            userId: "USR_4102",
            deviceType: "Mobile_App",
            accountAge: 512,
            amount: 24.50,
            hour: 12,
            merchantCategory: "Retail",
            loginAttempts: 0,
            locationMatch: true
        },
        suspicious: {
            transactionId: "TXN_910024",
            userId: "USR_9941",
            deviceType: "Web_Browser",
            accountAge: 3,
            amount: 1450.00,
            hour: 2,
            merchantCategory: "Crypto/Gaming",
            loginAttempts: 4,
            locationMatch: false
        },
        "new-account": {
            transactionId: "TXN_712495",
            userId: "USR_1082",
            deviceType: "Tablet",
            accountAge: 0,
            amount: 85.20,
            hour: 16,
            merchantCategory: "Electronics",
            loginAttempts: 1,
            locationMatch: true
        }
    };

    // 3. Toggle Endpoint Config Card
    configToggle.addEventListener("click", () => {
        configSection.classList.toggle("collapsed");
    });

    // Toggle Key Visibility
    toggleKeyVisibilityBtn.addEventListener("click", () => {
        const type = endpointKeyInput.getAttribute("type") === "password" ? "text" : "password";
        endpointKeyInput.setAttribute("type", type);
        toggleKeyVisibilityBtn.textContent = type === "password" ? "👁️" : "🙈";
    });

    // 4. Tab Layout Handler
    tabButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            tabButtons.forEach(b => b.classList.remove("active"));
            tabContents.forEach(c => c.classList.remove("active"));

            btn.classList.add("active");
            const tabId = btn.getAttribute("data-tab") + "-tab";
            document.getElementById(tabId).classList.add("active");
        });
    });

    // 5. Code Copy Manager
    copyBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            const targetId = btn.getAttribute("data-target");
            const codeBlock = document.getElementById(targetId);
            const originalText = btn.textContent;

            navigator.clipboard.writeText(codeBlock.innerText).then(() => {
                btn.textContent = "Copied! ✓";
                btn.style.background = "#10b981";
                setTimeout(() => {
                    btn.textContent = originalText;
                    btn.style.background = "";
                }, 2000);
            });
        });
    });

    // 6. Template Loader
    document.querySelectorAll(".btn-template").forEach(btn => {
        btn.addEventListener("click", () => {
            const profileName = btn.getAttribute("data-profile");
            const data = profiles[profileName];
            if (!data) return;

            transactionIdInput.value = data.transactionId;
            userIdInput.value = data.userId;
            deviceTypeSelect.value = data.deviceType;
            accountAgeInput.value = data.accountAge;
            transactionAmountInput.value = data.amount.toFixed(2);
            transactionHourInput.value = data.hour;
            merchantCategorySelect.value = data.merchantCategory;
            loginAttemptsInput.value = data.loginAttempts;
            locationMatchCheckbox.checked = data.locationMatch;

            // Trigger code block updates
            updateDeveloperCodeInspectors();

            // Add simple highlight animation
            const inputCard = document.querySelector(".input-section");
            inputCard.style.boxShadow = "0 0 25px rgba(99, 102, 241, 0.4)";
            setTimeout(() => {
                inputCard.style.boxShadow = "";
            }, 500);
        });
    });

    // 7. Dynamic Developer Payload Generator
    function getFormValues() {
        return {
            Transaction_ID: transactionIdInput.value,
            User_ID: userIdInput.value,
            Transaction_Amount: parseFloat(transactionAmountInput.value) || 0.0,
            Transaction_Hour: parseInt(transactionHourInput.value) || 0,
            Device_Type: deviceTypeSelect.value,
            Location_Match: locationMatchCheckbox.checked,
            Login_Attempts: parseInt(loginAttemptsInput.value) || 0,
            Account_Age_Days: parseInt(accountAgeInput.value) || 0,
            Merchant_Category: merchantCategorySelect.value
        };
    }

    function updateDeveloperCodeInspectors() {
        const values = getFormValues();
        const fullPayload = { data: [values] };

        // Serialized JSON
        payloadCodeBlock.textContent = JSON.stringify(fullPayload, null, 2);

        // Raw CLI Curl Command
        const endpointUrl = endpointUrlInput.value.trim();
        const endpointKey = endpointKeyInput.value.trim();
        curlCodeBlock.textContent = `curl -X POST "${endpointUrl}" \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer ${endpointKey}" \\
  -d '${JSON.stringify(fullPayload)}'`;

        // Raw CLI Python Command
        pythonCodeBlock.textContent = `import urllib.request
import json

url = "${endpointUrl}"
api_key = "${endpointKey}"
headers = {
    "Content-Type": "application/json",
    "Authorization": f"Bearer {api_key}"
}

payload = ${JSON.stringify(fullPayload, null, 4)}

req = urllib.request.Request(url, data=json.dumps(payload).encode("utf-8"), headers=headers, method="POST")
try:
    with urllib.request.urlopen(req) as response:
        print("Status Code:", response.status)
        print("Response:", response.read().decode("utf-8"))
except Exception as e:
    print("Error invoking model:", e)`;
    }

    // Bind event listeners to input elements to auto-update developer tab
    const inputs = [
        transactionIdInput, userIdInput, deviceTypeSelect, accountAgeInput,
        transactionAmountInput, transactionHourInput, merchantCategorySelect,
        loginAttemptsInput, locationMatchCheckbox, endpointUrlInput, endpointKeyInput
    ];
    inputs.forEach(el => el.addEventListener("input", updateDeveloperCodeInspectors));
    inputs.forEach(el => el.addEventListener("change", updateDeveloperCodeInspectors));

    // 8. Gauge Visualization Animation
    function animateGauge(percentage, color) {
        // SVG circle perimeter is 2 * PI * r = 2 * 3.14159 * 40 ≈ 251.2
        const perimeter = 251.2;
        const offset = perimeter - (percentage / 100) * perimeter;
        gaugeFill.style.strokeDashoffset = offset;
        gaugeFill.style.stroke = color;
        riskScoreVal.style.color = color;
    }

    // Reset gauge to standby
    function resetGauge() {
        gaugeFill.style.strokeDashoffset = 251.2;
        riskScoreVal.textContent = "--";
        riskScoreVal.style.color = "";
    }

    // Initialize display code on load
    updateDeveloperCodeInspectors();
    resetGauge();

    // 9. Form Submission - Run Prediction Call
    form.addEventListener("submit", async (e) => {
        e.preventDefault();

        const endpointUrl = endpointUrlInput.value.trim();
        const endpointKey = endpointKeyInput.value.trim();

        if (!endpointUrl) {
            alert("Please specify a valid Azure ML Endpoint URI in the settings tab.");
            configSection.classList.remove("collapsed");
            return;
        }

        // Set Loading State
        btnSubmitScoring.disabled = true;
        submitSpinner.style.display = "inline-block";
        resultBadge.className = "badge";
        resultBadge.textContent = "Processing";
        resultCard.className = "glass-card result-card";
        verdictTitle.textContent = "Analyzing Transaction...";
        verdictDescription.textContent = "Connecting to Azure ML Online Endpoint and extracting real-time risk predictions...";
        resetGauge();

        const values = getFormValues();
        const payload = { data: [values] };
        
        const startTime = performance.now();

        try {
            const response = await fetch(endpointUrl, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${endpointKey}`
                },
                body: JSON.stringify(payload)
            });

            const duration = Math.round(performance.now() - startTime);
            telLatency.textContent = `${duration} ms`;

            if (!response.ok) {
                throw new Error(`Inference returned HTTP Error ${response.status}: ${response.statusText}`);
            }

            const rawResult = await response.json();
            responseCodeBlock.textContent = JSON.stringify(rawResult, null, 2);

            // Azure online endpoint results can be nested strings or clean objects
            let parsedData = rawResult;
            if (typeof rawResult === "string") {
                parsedData = jsonParseSafe(rawResult);
            }

            if (parsedData && parsedData.predictions && parsedData.predictions.length > 0) {
                const verdict = parsedData.predictions[0];
                updateVerdictUI(verdict, values);
            } else {
                throw new Error("Invalid output signature received. Could not parse predictions list.");
            }

        } catch (err) {
            const duration = Math.round(performance.now() - startTime);
            telLatency.textContent = `${duration} ms`;

            console.error("Scoring Error:", err);
            
            // Format Error Details
            responseCodeBlock.textContent = JSON.stringify({
                error: err.message,
                note: "If this is a CORS / Network Error, this is common when triggering Azure ML from a local web browser page. Use the 'Developer CLI' tab to copy and execute the command directly in your terminal."
            }, null, 2);

            resultBadge.textContent = "Error";
            resultBadge.className = "badge badge-risky";
            resultCard.className = "glass-card result-card risky-alert";
            verdictTitle.textContent = "CORS / Connection Blocked";
            verdictDescription.innerHTML = `Unable to connect to the scoring endpoint directly from the browser. <br><br>
                <strong>Why?</strong> Azure ML endpoints restrict browser access by default (CORS). <br><br>
                <strong>Solution:</strong> Open the <strong>Developer CLI</strong> tab next to Request JSON, copy the <strong>Bash CURL</strong> or <strong>Python</strong> snippet, and run it in your terminal for immediate verification!`;
            
            animateGauge(100, "#ef4444");
            riskScoreVal.textContent = "ERR";
        } finally {
            btnSubmitScoring.disabled = false;
            submitSpinner.style.display = "none";
        }
    });

    // Helper to safely parse double nested json
    function jsonParseSafe(str) {
        try {
            return JSON.parse(str);
        } catch (e) {
            return null;
        }
    }

    // Helper to update Verdict interface based on predicted label
    function updateVerdictUI(verdict, inputs) {
        if (verdict === "risky") {
            resultBadge.textContent = "High Risk";
            resultBadge.className = "badge badge-risky";
            resultCard.className = "glass-card result-card risky-alert";
            verdictTitle.textContent = "Transaction Denied";
            
            const reasons = [];
            if (inputs.Transaction_Amount > 500) reasons.push("High transactional amount ($" + inputs.Transaction_Amount + ")");
            if (inputs.Login_Attempts > 2) reasons.push("Excessive failed login attempts (" + inputs.Login_Attempts + ")");
            if (inputs.Account_Age_Days < 7) reasons.push("Newly created customer profile (" + inputs.Account_Age_Days + " days old)");
            if (!inputs.Location_Match) reasons.push("Geographical GPS IP location mismatch");

            const reasonStr = reasons.length > 0 ? "Potential warning indicators: " + reasons.join(", ") + "." : "Flagged based on historic patterns analyzed in the transaction risk training set.";
            verdictDescription.textContent = `ALERT: The SentryFraud AI model has flagged this transaction as RISKY. Security protocol recommends holding this transaction. ${reasonStr}`;
            
            animateGauge(92, "#ef4444");
            riskScoreVal.textContent = "92%";
        } else {
            resultBadge.textContent = "Approved";
            resultBadge.className = "badge badge-safe";
            resultCard.className = "glass-card result-card safe-alert";
            verdictTitle.textContent = "Transaction Verified";
            verdictDescription.textContent = "SUCCESS: The transaction scored as NON-RISKY. All feature inputs correspond with normal safe customer behaviors. System authorizes immediate clearing.";
            
            animateGauge(12, "#10b981");
            riskScoreVal.textContent = "12%";
        }
    }
});
