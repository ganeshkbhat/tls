const tls = require('tls');

function runTLSServer(config, callbacks) {
    const options = {
        key: config.key,
        cert: config.cert,
        ca: config.ca,
        requestCert: config.requestCert,
        rejectUnauthorized: config.rejectUnauthorized
    };

    // 1. Create instance WITHOUT a callback to handle it manually via listeners
    const server = tls.createServer(options);

    // 2. ATTACH ALL LISTENERS IMMEDIATELY
    server.on('secureConnection', (socket) => {
        if (socket.authorized) {
            if (callbacks.onSecureConnection) callbacks.onSecureConnection(socket);
        } else {
            // Detailed callback for failed auth
            if (callbacks.onUnauthorizedConnection) {
                callbacks.onUnauthorizedConnection(socket, socket.authorizationError);
            }
        }
    });

    server.on('connection', (rawSocket) => {
        if (callbacks.onRawConnection) callbacks.onRawConnection(rawSocket);
    });

    server.on('listening', () => {
        if (callbacks.onListening) callbacks.onListening();
    });

    server.on('error', (err) => {
        if (callbacks.onError) callbacks.onError(err);
    });

    server.on('close', () => {
        if (callbacks.onClose) callbacks.onClose();
    });

    // 3. START NETWORK ACTION LAST
    server.listen(config.port, config.host);

    return server;
}

function runTLSClient(config, callbacks) {
    const options = {
        key: config.key,
        cert: config.cert,
        ca: config.ca,
        rejectUnauthorized: true 
    };

    // Use the low-level connect so we can bind listeners before the handshake completes
    const socket = tls.connect(config.port, config.host, options);

    socket.setEncoding('utf8');

    // Attach listeners BEFORE the 'secureConnect' event can fire
    socket.on('secureConnect', () => {
        if (socket.authorized) {
            if (callbacks.onConnect) callbacks.onConnect(socket);
        } else {
            if (callbacks.onUnauthorized) callbacks.onUnauthorized(socket.authorizationError);
            socket.destroy();
        }
    });

    socket.on('data', (data) => {
        if (callbacks.onData) callbacks.onData(data);
    });

    socket.on('error', (err) => {
        if (callbacks.onError) callbacks.onError(err);
    });

    socket.on('end', () => {
        if (callbacks.onEnd) callbacks.onEnd();
    });

    socket.on('close', (hadError) => {
        if (callbacks.onClose) callbacks.onClose(hadError);
    });

    return socket;
}

module.exports = { runTLSServer, runTLSClient };