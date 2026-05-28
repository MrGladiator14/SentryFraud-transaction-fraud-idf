document.addEventListener("DOMContentLoaded", () => {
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

            const inputCard = document.querySelector(".input-section");
            inputCard.style.boxShadow = "0 0 25px rgba(99, 102, 241, 0.4)";
            setTimeout(() => {
                inputCard.style.boxShadow = "";
            }, 500);
        });
    });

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

    function animateGauge(percentage, color) {
        const perimeter = 251.2;
        const offset = perimeter - (percentage / 100) * perimeter;
        gaugeFill.style.strokeDashoffset = offset;
        gaugeFill.style.stroke = color;
        riskScoreVal.style.color = color;
    }

    function resetGauge() {
        gaugeFill.style.strokeDashoffset = 251.2;
        riskScoreVal.textContent = "--";
        riskScoreVal.style.color = "";
    }

    resetGauge();
    const htmlEl = document.documentElement;
    const themeToggle = document.getElementById('theme-toggle');
    const savedTheme = localStorage.getItem('theme');
    console.log('Theme toggle script initialized');
    console.log('Saved theme:', savedTheme);
    if (savedTheme === 'light') {
        htmlEl.classList.add('light-mode');
        if (themeToggle) themeToggle.checked = true;
        console.log('Applied light mode from saved preference');
    }
    if (themeToggle) {
        themeToggle.addEventListener('change', (e) => {
            if (e.target.checked) {
                htmlEl.classList.add('light-mode');
                localStorage.setItem('theme', 'light');
                console.log('User toggled to light mode');
            } else {
                htmlEl.classList.remove('light-mode');
                localStorage.setItem('theme', 'dark');
                console.log('User toggled to dark mode');
            }
        });
    }

    form.addEventListener("submit", async (e) => {
        e.preventDefault();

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
            const response = await fetch("/api/score", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            });

            const duration = Math.round(performance.now() - startTime);
            telLatency.textContent = `${duration} ms`;

            if (!response.ok) {
                const errText = await response.text();
                throw new Error(`Inference returned HTTP Error ${response.status}: ${errText}`);
            }

            const rawResult = await response.json();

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

            resultBadge.textContent = "Error";
            resultBadge.className = "badge badge-risky";
            resultCard.className = "glass-card result-card risky-alert";
            verdictTitle.textContent = "Analysis Failed";
            verdictDescription.innerHTML = `An error occurred while connecting to the backend:<br><br><strong>${err.message}</strong>`;
            
            animateGauge(100, "#ef4444");
            riskScoreVal.textContent = "ERR";
        } finally {
            btnSubmitScoring.disabled = false;
            submitSpinner.style.display = "none";
        }
    });

    function jsonParseSafe(str) {
        try {
            return JSON.parse(str);
        } catch (e) {
            return null;
        }
    }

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
