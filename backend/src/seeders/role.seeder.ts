
import 'dotenv/config';
import mongoose from 'mongoose';

import connectDatabase from '../config/database.config';
import RoleModel from '../models/roles-permission.model';
import { RolePermissions } from '../utils/role-permission';

const seedRoles = async (): Promise<void> => {
    console.log('Starting role seeding...');

    let session: mongoose.ClientSession | undefined;

    try {
        await connectDatabase();

        console.log('Starting role seeding transaction...');

        session = await mongoose.startSession();

        await session.withTransaction(async () => {
            for (const [roleName, permissions] of Object.entries(RolePermissions)) {

                await RoleModel.updateOne(
                    { name: roleName },
                    {
                        $set: {
                            permission: permissions,
                        },
                    },
                    {
                        upsert: true,
                        session,
                        setDefaultsOnInsert: true,
                    }
                );

                console.log(`Role ${roleName} seeded successfully.`);
            }
        });

        console.log('All roles seeded successfully!');

    } catch (error) {
        console.error('Error during role seeding:', error);
        process.exitCode = 1;

    } finally {
        if (session) {
            await session.endSession();
        }

        await mongoose.disconnect();

        console.log('MongoDB connection closed.');
    }
};

seedRoles().catch((error) => {
    console.error('Unexpected seeder error:', error);
    process.exitCode = 1;
});
