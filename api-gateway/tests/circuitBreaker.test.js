const CircuitBreaker = require('../src/services/circuitBreaker');

describe('Circuit Breaker Unit Tests', () => {
    let breaker;
    const mockSuccess = jest.fn(() => Promise.resolve({ data: 'ok' }));
    const mockFailure = jest.fn(() => Promise.reject(new Error('fail')));

    beforeEach(() => {
        jest.clearAllMocks();
        // Set threshold to 2 for faster testing
        breaker = new CircuitBreaker(mockSuccess, { failureThreshold: 2, resetTimeout: 100 });
    });

    test('Initial state should be CLOSED', () => {
        expect(breaker.state).toBe('CLOSED');
    });

    test('Transitions to OPEN after failure threshold is hit', async () => {
        breaker.requestFunction = mockFailure;
        
        // First failure
        await expect(breaker.fire({})).rejects.toThrow();
        // Second failure (hits threshold of 2)
        await expect(breaker.fire({})).rejects.toThrow();
        
        expect(breaker.state).toBe('OPEN');
    });

    test('Returns 503-style error message when state is OPEN', async () => {
        breaker.state = 'OPEN';
        breaker.lastFailureTime = Date.now();
        
        // Logic check: When OPEN, it should throw CIRCUIT_OPEN error immediately
        await expect(breaker.fire({})).rejects.toThrow('CIRCUIT_OPEN');
    });
});