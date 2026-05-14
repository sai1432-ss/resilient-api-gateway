const request = require('supertest');
const express = require('express');
// Import your app logic (ensure you export it from index.js)
const app = require('../src/index'); 

describe('ML Service Flakiness Verification', () => {
    test('Verify service returns 200 or 500 status codes', async () => {
        const res = await request(app).post('/predict').send({ data: [1, 2] });
        // The service is designed to return either success or simulated failure
        expect([200, 500]).toContain(res.statusCode);
    });

    test('Verify response includes prediction on success', async () => {
        const res = await request(app).post('/predict').send({ data: [1, 2] });
        if (res.statusCode === 200) {
            expect(res.body).toHaveProperty('prediction');
        }
    });
});