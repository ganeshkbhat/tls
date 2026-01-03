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

    // Create the server instance
    const server = tls.createServer(options, (socket) => {
        // This is the 'secureConnection' listener
        callbacks.onConnection(socket);
    });

    // Attach lifecycle listeners
    server.on('listening', callbacks.onListening);
    server.on('error', callbacks.onError);
    server.on('close', callbacks.onClose);

    // Start the server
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
        rejectUnauthorized: true // Ensures server cert is valid against CA
    };

    const socket = tls.connect(config.port, config.host, options, () => {
        // Check if the server's certificate was authorized by our CA
        if (socket.authorized) {
            callbacks.onConnect(socket);
        } else {
            console.error(`[Client] Authorization Failed: ${socket.authorizationError}`);
            socket.end();
        }
    });

    socket.setEncoding('utf8');

    // Attach listeners
    socket.on('data', callbacks.onData);
    socket.on('error', callbacks.onError);
    socket.on('end', callbacks.onEnd);
    socket.on('close', callbacks.onClose);

    return socket;
}

module.exports = {
    runTLSServer,
    runTLSClient
}

