describe('Event Consumer Logic', () => {
    const mockEventJson = JSON.stringify({
        eventType: 'CIRCUIT_STATE_CHANGED',
        oldState: 'CLOSED',
        newState: 'OPEN',
        timestamp: new Date().toISOString()
    });

    test('Correctlly parses and identifies event types', () => {
        const parsed = JSON.parse(mockEventJson);
        expect(parsed.eventType).toBe('CIRCUIT_STATE_CHANGED');
        expect(parsed.newState).toBe('OPEN');
    });
});