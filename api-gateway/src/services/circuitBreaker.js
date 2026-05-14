const { logEvent } = require('./eventLogger');

class CircuitBreaker {
    constructor(requestFunction, options = {}) {
        this.requestFunction = requestFunction;
        this.failureThreshold = options.failureThreshold || 3; 
        this.resetTimeout = options.resetTimeout || 10000; 

        this.state = 'CLOSED';
        this.failures = 0;
        this.lastFailureTime = null;
    }

    async transitionTo(newState) {
        const oldState = this.state;
        this.state = newState;
        console.log(`Circuit State Change: ${oldState} -> ${newState}`);
        
        await logEvent('CIRCUIT_STATE_CHANGED', { oldState, newState });
    }

    async fire(payload) {
        if (this.state === 'OPEN') {
            if (Date.now() - this.lastFailureTime > this.resetTimeout) {
                await this.transitionTo('HALF_OPEN');
            } else {
                throw new Error('CIRCUIT_OPEN');
            }
        }

        try {
            const response = await this.requestFunction(payload);
            return await this.onSuccess(response);
        } catch (error) {
            return await this.onFailure(error);
        }
    }

    async onSuccess(response) {
        this.failures = 0; 
        if (this.state === 'HALF_OPEN') {
            await this.transitionTo('CLOSED');
        }
        return response;
    }

    async onFailure(error) {
        this.failures++;
        this.lastFailureTime = Date.now();
        
        // Debug visibility line so you can see why it's breaking in terminal
        console.error(`[Breaker Counter] Failures: ${this.failures}/${this.failureThreshold} | Reason: ${error.message}`);

        if (this.state === 'HALF_OPEN' || this.failures >= this.failureThreshold) {
            if (this.state !== 'OPEN') {
                await this.transitionTo('OPEN');
            }
        }
        throw error;
    }
}


module.exports = CircuitBreaker;