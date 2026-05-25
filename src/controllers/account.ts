import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import prisma from '../utils/prisma';
import { createAccountExternal } from '../utils/nibss';

export const createAccount = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user!.id;
        
        const existingAccount = await prisma.account.findUnique({ where: { userId } });
        if (existingAccount) {
            return res.status(400).json({ message: 'User already has an account. Max 1 account per customer.' });
        }

        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (!user) return res.status(404).json({ message: 'User not found' });

        // We assume dob is passed in body since it's required by NIBSS
        const { dob } = req.body;
        if (!dob) return res.status(400).json({ message: 'dob is required for NIBSS account creation' });

        // Default to BVN for kycType, or determine from user if possible.
        // For simplicity, we just pass what the user has.
        // In a real scenario we'd track if it's BVN or NIN. Assuming BVN for now as per NIBSS payload.
        const externalAccount = await createAccountExternal('BVN', user.bvnOrNin, dob);

        const account = await prisma.account.create({
            data: {
                userId,
                accountNumber: externalAccount.accountNumber,
                balance: 15000 // Assignment requires pre-funding with 15k
            }
        });

        return res.status(201).json({ message: 'Account created successfully', account });
    } catch (error: any) {
        console.error('Account Creation Error:', error);
        return res.status(500).json({ message: error.message || 'Internal Server Error' });
    }
};

export const getBalance = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user!.id;
        const account = await prisma.account.findUnique({ where: { userId } });
        
        if (!account) {
            return res.status(404).json({ message: 'Account not found' });
        }

        return res.status(200).json({ accountNumber: account.accountNumber, balance: account.balance });
    } catch (error) {
        console.error('Get Balance Error:', error);
        return res.status(500).json({ message: 'Internal Server Error' });
    }
};
