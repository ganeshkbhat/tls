const tls = require('tls');
const fs = require('fs');

/**
 * Function to initialize and run the TLS Server
 */
function runTLSServer(config, callbacks) {
    const options = {
        key: config.key,
        cert: config.cert,
        ca: config.ca,
        requestCert: config.requestCert,
        rejectUnauthorized: config.rejectUnauthorized
    };

    const server = tls.createServer(options, (socket) => {
        callbacks.onConnection(socket);
    });

    server.on('listening', callbacks.onListening);
    server.on('error', callbacks.onError);
    server.on('close', callbacks.onClose);

    server.listen(config.port, config.host);
    return server;
}

/**
 * Main function to run the client
 */
function runTLSClient(config, callbacks) {
    const options = {
        key: config.key,
        cert: config.cert,
        ca: config.ca,
        rejectUnauthorized: true 
    };

    const socket = tls.connect(config.port, config.host, options, () => {
        if (socket.authorized) {
            callbacks.onConnect(socket);
        } else {
            // Force an error if authorization fails to trigger the correct hook
            const authError = new Error(`Authorization Failed: ${socket.authorizationError}`);
            socket.emit('error', authError);
            socket.destroy();
        }
    });

    socket.setEncoding('utf8');

    socket.on('data', callbacks.onData);
    socket.on('error', (err) => {
        // Guard against calling error if socket is already destroyed
        if (!socket.destroyed) {
            callbacks.onError(err);
        }
    });
    socket.on('end', callbacks.onEnd);
    socket.on('close', callbacks.onClose);

    return socket;
}

module.exports = { runTLSServer, runTLSClient };