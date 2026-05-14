const Redis = require('ioredis');
const redis = new Redis({
    // Use the REDIS_HOST env var if it exists, otherwise default to localhost
    host: process.env.REDIS_HOST || 'localhost', 
    port: process.env.REDIS_PORT || 6379,
    retryStrategy: (times) => Math.min(times * 50, 2000)
});

const STREAM_NAME = 'gateway_events';

const logEvent = async (eventType, details) => {
    const eventData = {
        eventType,
        timestamp: new Date().toISOString(),
        ...details
    };

    try {
        // Publish JSON event to Redis Stream as per image_57c76d.png
        await redis.xadd(STREAM_NAME, '*', 'event', JSON.stringify(eventData));
        console.log(`[Event Logged] ${eventType}`);
    } catch (err) {
        console.error('Failed to log event to Redis:', err);
    }
};

module.exports = { logEvent };