const express = require('express');
const axios = require('axios');
const rateLimiter = require('./middlewares/rateLimiter');
const CircuitBreaker = require('./services/circuitBreaker');

const app = express();
app.use(express.json());

// RECTIFIED: Use Docker service alias name instead of localhost
const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://ml-service:5001/predict';

const callMLService = async (body) => {
    return await axios.post(ML_SERVICE_URL, body);
};

const mlBreaker = new CircuitBreaker(callMLService, {
    failureThreshold: 3,
    resetTimeout: 15000 
});

app.get('/health', (req, res) => res.status(200).send('OK'));

app.post('/api/v1/inference', rateLimiter, async (req, res) => {
    try {
        const response = await mlBreaker.fire(req.body);
        // RECTIFIED: Securely pass down response data from Axios
        return res.status(200).json(response.data);
    } catch (error) {
        if (error.message === 'CIRCUIT_OPEN') {
            return res.status(503).json({ 
                error: 'Service Temporarily Unavailable',
                message: 'Circuit breaker is open due to downstream failures.' 
            });
        }
        // Fallback layout mapping for general connection issues
        return res.status(500).json({ error: 'Downstream failure', details: error.message });
    }
});

app.listen(5000, () => console.log('YAYAYA Resilient Gateway online at 5000'));