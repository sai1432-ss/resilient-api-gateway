const Redis = require('ioredis');
const redis = new Redis();

async function verifyStream() {
    console.log("Checking Redis Stream for recent events...");
    const events = await redis.xrevrange('gateway_events', '+', '-', 'COUNT', 1);
    
    if (events.length > 0) {
        const eventData = JSON.parse(events[0][1][1]);
        console.log(`Successfully verified event publishing: ${eventData.eventType}`);
    } else {
        console.error("No events found in Redis Stream!");
    }
    process.exit();
}

verifyStream();