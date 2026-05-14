const express = require('express');
const app = express();
app.use(express.json());

app.post('/predict', async (req, res) => {
    // 1. Simulate a random delay (50-250ms)
    const delay = Math.floor(Math.random() * 200) + 50;
    await new Promise(resolve => setTimeout(resolve, delay));

    // 2. Simulate 20% failure rate (80% success rate)
    const shouldFail = Math.random() < 0.20;

    if (shouldFail) {
        console.log(`[ML Service] Failing request intentionally after ${delay}ms`);
        return res.status(500).json({ error: "Internal Server Error" });
    }

    // 3. The remaining 80% succeed
    console.log(`[ML Service] Successful prediction after ${delay}ms`);
    return res.status(200).json({
        prediction: [0.85, 0.15],
        status: "success",
        latency: `${delay}ms`
    });
});

const PORT = 5001;
app.listen(PORT, '0.0.0.0', () => console.log(`Flaky ML Service running on port ${PORT}`));