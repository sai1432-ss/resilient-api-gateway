describe('Event Consumer Logic', () => {
    const mockEventJson = JSON.stringify({
        eventType: 'RATE_LIMITED',
        clientIp: '127.0.0.1',
        timestamp: new Date().toISOString()
    });

    test('Should correctly parse event JSON', () => {
        const parsed = JSON.parse(mockEventJson);
        expect(parsed.eventType).toBe('RATE_LIMITED');
        expect(parsed.clientIp).toBe('127.0.0.1');
    });
});