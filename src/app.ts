import express, { Application, Request, Response, Router } from 'express';
import path from 'path';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { errorHandler } from './middlewares/error.middleware';
import authRoutes from './modules/auth/auth.routes';
import propertyRoutes from './modules/properties/property.routes';
import tenantOnboardRoutes from './modules/properties/tenant-onboard.routes';
import propertyLayoutRoutes from './modules/layouts/property-layout.routes';
import elementRoutes from './modules/layouts/element.routes';
import spaceRoutes from './modules/layouts/space.routes';
import inspectionRoutes from './modules/inspections/inspection.routes';

const API_PREFIX = '/api/v1';

const STATIC_DIRS = ['uploads', 'reports'] as const;

const API_ROUTES: ReadonlyArray<[string, Router]> = [
    ['/auth', authRoutes],
    ['/properties', propertyRoutes],
    ['/owner', tenantOnboardRoutes],
    ['/property-layouts', propertyLayoutRoutes],
    ['/elements', elementRoutes],
    ['/spaces', spaceRoutes],
    ['/inspections', inspectionRoutes],
];

const registerMiddlewares = (app: Application): void => {
    app.use(helmet());
    app.use(cors());
    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));
    app.use(morgan('dev'));
};

const registerStaticAssets = (app: Application): void => {
    STATIC_DIRS.forEach((dir) => {
        app.use(`/${dir}`, express.static(path.join(process.cwd(), dir)));
    });
};

const registerRoutes = (app: Application): void => {
    app.get('/', (_req: Request, res: Response) => {
        res.json({ message: 'Welcome to Nestral Backend API' });
    });

    API_ROUTES.forEach(([route, router]) => app.use(`${API_PREFIX}${route}`, router));
};

export const createApp = (): Application => {
    const app = express();

    registerMiddlewares(app);
    registerStaticAssets(app);
    registerRoutes(app);
    app.use(errorHandler);

    return app;
};

const app = createApp();

export default app;