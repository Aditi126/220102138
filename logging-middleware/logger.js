const logLevel = ["debug", "info", "warn", "error", "fatal"]
function Log(stack, level, packages, message) {
    const logData = {
        timestamp: new Date().toISOString(),
        stack,
        level,
        packages,
        message
    };
    fetch('http://test-server/api/logs', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(logData)
    }).catch(error => {
        console.error('Failed to send log to test server:', error);
    });
}