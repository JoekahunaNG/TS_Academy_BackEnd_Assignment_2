import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../utils/prisma';
import { validateBvn, validateNin } from '../utils/nibss';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-local-key';

export const onboardCustomer = async (req: Request, res: Response) => {
    try {
        const { email, password, kycType, kycId } = req.body;

        if (!email || !password || !kycType || !kycId) {
            return res.status(400).json({ message: 'Missing required fields' });
        }

        // Check if user already exists
        const existingUser = await prisma.user.findFirst({
            where: { OR: [{ email }, { bvnOrNin: kycId }] }
        });
        if (existingUser) {
            return res.status(409).json({ message: 'User with email or KYC ID already exists' });
        }

        // Validate KYC with NIBSS
        let isValidKyc = false;
        try {
            if (kycType.toUpperCase() === 'BVN') {
                const bvnRes = await validateBvn(kycId);
                isValidKyc = bvnRes.valid === true;
            } else if (kycType.toUpperCase() === 'NIN') {
                const ninRes = await validateNin(kycId);
                isValidKyc = ninRes.valid === true;
            } else {
                return res.status(400).json({ message: 'Invalid KYC type. Must be BVN or NIN' });
            }
        } catch (err: any) {
            return res.status(400).json({ message: err.message || 'KYC Validation Failed' });
        }

        if (!isValidKyc) {
            return res.status(400).json({ message: 'KYC Verification Failed' });
        }

        // Hash password and create user
        const passwordHash = await bcrypt.hash(password, 10);
        const user = await prisma.user.create({
            data: {
                email,
                passwordHash,
                bvnOrNin: kycId,
                isVerified: true
            }
        });

        return res.status(201).json({ message: 'Customer onboarded successfully', userId: user.id });

    } catch (error) {
        console.error('Onboarding Error:', error);
        return res.status(500).json({ message: 'Internal Server Error' });
    }
};

export const loginCustomer = async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        const isMatch = await bcrypt.compare(password, user.passwordHash);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '2h' });
        return res.status(200).json({ message: 'Login successful', token });
    } catch (error) {
        console.error('Login Error:', error);
        return res.status(500).json({ message: 'Internal Server Error' });
    }
};
