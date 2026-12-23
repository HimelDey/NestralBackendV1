import './config/mongoose.config'; // Must be first — before any model import
import { Server } from 'http';
import mongoose from 'mongoose';
import app from './app';
import { config } from './config';
import { connectDB } from './config/db';
import logger from './utils/logger';

const SHUTDOWN_TIMEOUT_MS = 10_000;

let server: Server | undefined;
let isShuttingDown = false;

const shutdown = async (reason: string, exitCode = 0): Promise<void> => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    logger.info(`Shutting down (${reason})`);

    const forceExit = setTimeout(() => {
        logger.error('Graceful shutdown timed out, forcing exit');
        process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);
    forceExit.unref();

    try {
        if (server) {
            await new Promise<void>((resolve, reject) =>
                server!.close((err) => (err ? reject(err) : resolve())),
            );
        }
        await mongoose.connection.close();
    } catch (error) {
        logger.error('Error during shutdown', error);
        exitCode = 1;
    }
    process.exit(exitCode);
};

const startServer = async (): Promise<void> => {
    await connectDB();

    server = app.listen(config.port, () => {
        logger.info(`Server running in ${config.env} mode on port ${config.port}`);
    });
};

['SIGINT', 'SIGTERM'].forEach((signal) => process.on(signal, () => void shutdown(signal)));
process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled rejection', reason);
    void shutdown('unhandledRejection', 1);
});
process.on('uncaughtException', (error) => {
    logger.error('Uncaught exception', error);
    void shutdown('uncaughtException', 1);
});

startServer().catch((error) => {
    logger.error('Failed to start server', error);
    process.exit(1);
});
