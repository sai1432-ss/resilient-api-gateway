const Redis = require('ioredis');
const redis = new Redis({
    // Use the REDIS_HOST env var if it exists, otherwise default to localhost
    host: process.env.REDIS_HOST || 'localhost', 
    port: process.env.REDIS_PORT || 6379,
    retryStrategy: (times) => Math.min(times * 50, 2000)
});
const { logEvent } = require('../services/eventLogger'); // New Import

const rateLimiter = async (req, res, next) => {
    const clientIp = req.ip;
    const key = `rate_limit:${clientIp}`;
    const limit = 5;
    const windowSeconds = 10;

    try {
        const currentRequests = await redis.incr(key);

        if (currentRequests === 1) {
            await redis.expire(key, windowSeconds);
        }

        const remaining = Math.max(0, limit - currentRequests);
        res.set('X-RateLimit-Remaining', remaining);

        if (currentRequests > limit) {
            await logEvent('RATE_LIMITED', { clientIp }); 
            
            return res.status(429).json({ 
                error: 'Too Many Requests',
                message: 'Rate limit exceeded. Try again later.' 
            });
        }

        next();
    } catch (err) {
        console.error('Redis Error:', err);
        next();
    }
};

module.exports = rateLimiter;