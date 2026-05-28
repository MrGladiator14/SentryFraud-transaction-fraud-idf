require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 8080;

app.use(cors());
app.use(express.json());

app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/score', async (req, res) => {
    try {
        const endpointUrl = process.env.AZURE_ML_ENDPOINT_URL;
        const endpointKey = process.env.AZURE_ML_ENDPOINT_KEY;

        if (!endpointUrl || !endpointKey) {
            return res.status(500).json({ error: "Server misconfiguration: missing Azure ML Endpoint URL or Key" });
        }

        const payload = req.body;

        const response = await fetch(endpointUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${endpointKey}`
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Azure ML Error (${response.status}): ${errorText}`);
        }

        const data = await response.json();
        res.json(data);
    } catch (error) {
        console.error("Error proxying request:", error);
        res.status(500).json({ error: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
