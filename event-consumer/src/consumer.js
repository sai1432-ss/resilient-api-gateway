const Redis = require('ioredis');

// 3. Resilience: Setup redis with automatic reconnection handling
const redis = new Redis({
    // Use the REDIS_HOST env var if it exists, otherwise default to localhost
    host: process.env.REDIS_HOST || 'localhost', 
    port: process.env.REDIS_PORT || 6379,
    retryStrategy: (times) => Math.min(times * 50, 2000)
});

const STREAM_NAME = 'gateway_events';

async function consumeEvents() {
    // 1. Subscription: Connect to the Redis Stream
    console.log('--- Event Consumer Started: Subscribed to Redis Stream ---');
    
    let lastId = '$'; // '$' tells Redis to only read NEW messages arriving after start

    while (true) {
        try {
            // Blocking read: Wait indefinitely (BLOCK 0) for new events
            const results = await redis.xread('BLOCK', 0, 'STREAMS', STREAM_NAME, lastId);

            if (results) {
                const [stream, messages] = results[0];

                for (const [id, [fieldName, eventJson]] of messages) {
                    // 2. Processing: Parse JSON and log to console
                    const event = JSON.parse(eventJson);
                    
                    console.log(`\n[EVENT RECEIVED] ID: ${id}`);
                    console.log(`Type:      ${event.eventType}`);
                    console.log(`Time:      ${event.timestamp}`);
                    
                    if (event.eventType === 'RATE_LIMITED') {
                        console.log(`Details:   Denied access to IP ${event.clientIp}`);
                    } else if (event.eventType === 'CIRCUIT_STATE_CHANGED') {
                        console.log(`Details:   State Transition [${event.oldState}] -> [${event.newState}]`);
                    }

                    // Update lastId to continue reading from the next message
                    lastId = id;
                }
            }
        } catch (err) {
            // 3. Resilience: Log connection/processing errors gracefully
            console.error('Consumer Error encountered:', err.message);
            // Small delay before retrying loop to avoid tight failure loops
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
    }
}

// Global error handlers for resilience
redis.on('error', (err) => console.error('Redis Connection Error:', err));

consumeEvents();