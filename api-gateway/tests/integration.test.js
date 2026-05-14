const request = require('supertest');
const Redis = require('ioredis');

const GATEWAY_URL = 'http://localhost:5000';
const redis = new Redis({ host: 'localhost', port: 6379 });

describe('API Gateway Integration Tests', () => {
    
    afterAll(async () => {
        await redis.quit();
    });

    beforeEach(async () => {
        // Clear rate limits before each test
        const keys = await redis.keys('rate_limit:*');
        if (keys.length > 0) await redis.del(keys);
    });

    test('Verify Rate Limiting: 429 after 5 requests', async () => {
        for (let i = 0; i < 5; i++) {
            await request(GATEWAY_URL).post('/api/v1/inference').send({ data: [1.1] });
        }
        const res = await request(GATEWAY_URL).post('/api/v1/inference').send({ data: [1.1] });
        expect(res.statusCode).toBe(429);
    });

    test('Verify Circuit Breaker: 503 after threshold failures', async () => {
        console.log("Stressing gateway to trip circuit... this may take a moment.");
        
        let tripped = false;
        // We attempt up to 50 requests to catch 3 consecutive failures 
        // given the 20% random failure rate.
        for (let i = 0; i < 50; i++) {
            const res = await request(GATEWAY_URL).post('/api/v1/inference').send({ data: [1.1] });
            if (res.statusCode === 503) {
                tripped = true;
                break;
            }
        }
        
        expect(tripped).toBe(true);
    }, 20000); // Increase timeout for this test to 20s
});