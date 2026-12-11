
import 'dotenv/config';

import express, { Request, Response } from 'express';
import cors from 'cors';
import passport from 'passport';

import { config } from './config/app.config';
import connectDatabase from './config/database.config';
import { errorHandler } from './middlewares/errorHandler.middleware';

import './config/passport.config';
import { passportAuthenticationJWT } from './config/passport.config';

import authRoutes from './routes/auth.route';
import userRoutes from './routes/user.routes';
import workspaceRoutes from './routes/workspace.route';
import memberRoutes from './routes/member.routes';
import projectRoutes from './routes/project.routes';
import taskRoutes from './routes/task.route';

// Initialize Express
const app = express();

const BASE_PATH = config.BASE_PATH;

// IMPORTANT: Must exactly match your frontend origin.
// Do not include /project-management/ or a trailing slash.
const FRONTEND_ORIGIN = config.FRONTEND_ORIGIN;

// CORS configuration
const corsOptions: cors.CorsOptions = {
    origin: config.FRONTEND_ORIGIN,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    optionsSuccessStatus: 204,
};

// CORS MUST BE BEFORE OTHER MIDDLEWARE AND ROUTES
app.use(cors(corsOptions));

// Parse incoming requests
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Initialize Passport
app.use(passport.initialize());

// Test route
app.get('/', (req: Request, res: Response):void => {
    res.status(200).json({
        message: 'Backend Running Successfully',
    });
});

// Authentication routes
app.use(`${BASE_PATH}/auth`, authRoutes);

// Protected user routes
app.use(
    `${BASE_PATH}/user`,
    passportAuthenticationJWT,
    userRoutes
);

// Protected workspace routes
app.use(
    `${BASE_PATH}/workspace`,
    passportAuthenticationJWT,
    workspaceRoutes
);

// Protected member routes
app.use(
    `${BASE_PATH}/member`,
    passportAuthenticationJWT,
    memberRoutes
);

// Protected project routes
app.use(
    `${BASE_PATH}/project`,
    passportAuthenticationJWT,
    projectRoutes
);

// Protected task routes
app.use(
    `${BASE_PATH}/task`,
    passportAuthenticationJWT,
    taskRoutes
);

// Global error handler
app.use(errorHandler);

// Start server
const startServer = async () => {
    try {
        await connectDatabase();
        const PORT = process.env.PORT || config.PORT;
        app.listen(config.PORT, () => {
            console.log(
                `Server listening on port ${PORT} in ${config.NODE_ENV} mode`
            );
            console.log('MongoDB connected successfully!');
            console.log(`Allowed frontend origin: ${FRONTEND_ORIGIN}`);
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
};

startServer();
