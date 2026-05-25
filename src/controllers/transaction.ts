import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import prisma from '../utils/prisma';
import { nameEnquiry, interBankTransfer } from '../utils/nibss';

export const doNameEnquiry = async (req: AuthRequest, res: Response) => {
    try {
        const accountNumber = req.params.accountNumber as string;
        
        // 1. Check if the account belongs to our bank
        const localAccount = await prisma.account.findUnique({
            where: { accountNumber },
            include: { user: true }
        });

        if (localAccount) {
            return res.status(200).json({
                accountNumber,
                accountName: "Local User", // In a real scenario, use actual name
                bankName: "AntigravityBank"
            });
        }

        // 2. If not local, do inter-bank check
        const externalData = await nameEnquiry(accountNumber);
        return res.status(200).json(externalData);

    } catch (error: any) {
        return res.status(404).json({ message: error.message || 'Name Enquiry failed' });
    }
};

export const transfer = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user!.id;
        const { to, amount } = req.body;
        const transferAmount = parseFloat(amount);

        if (isNaN(transferAmount) || transferAmount <= 0) {
            return res.status(400).json({ message: 'Invalid amount' });
        }

        // Find sender
        const senderAccount = await prisma.account.findUnique({ where: { userId } });
        if (!senderAccount) return res.status(404).json({ message: 'Sender account not found' });

        if (senderAccount.balance < transferAmount) {
            return res.status(400).json({ message: 'Insufficient funds' });
        }

        // Find receiver
        const receiverAccount = await prisma.account.findUnique({ where: { accountNumber: to } });

        const reference = `TX${Date.now()}${Math.floor(Math.random()*1000)}`;
        
        if (receiverAccount) {
            // Intra-bank transfer
            await prisma.$transaction([
                prisma.account.update({
                    where: { id: senderAccount.id },
                    data: { balance: { decrement: transferAmount } }
                }),
                prisma.account.update({
                    where: { id: receiverAccount.id },
                    data: { balance: { increment: transferAmount } }
                }),
                prisma.transaction.create({
                    data: {
                        reference,
                        senderAccountId: senderAccount.id,
                        receiverAccountId: receiverAccount.id,
                        amount: transferAmount,
                        type: 'INTRA',
                        status: 'SUCCESS'
                    }
                })
            ]);

            return res.status(200).json({ message: 'Intra-bank transfer successful', status: 'SUCCESS', reference });
        } else {
            // Inter-bank transfer
            const nibssResponse = await interBankTransfer(senderAccount.accountNumber, to, amount.toString());
            
            await prisma.$transaction([
                prisma.account.update({
                    where: { id: senderAccount.id },
                    data: { balance: { decrement: transferAmount } }
                }),
                prisma.transaction.create({
                    data: {
                        reference: nibssResponse.transactionId || reference, // Use external ID if available
                        senderAccountId: senderAccount.id,
                        amount: transferAmount,
                        type: 'INTER',
                        status: 'SUCCESS'
                    }
                })
            ]);

            return res.status(200).json({ message: 'Inter-bank transfer successful', status: 'SUCCESS', reference: nibssResponse.transactionId || reference });
        }

    } catch (error: any) {
        console.error('Transfer Error:', error);
        return res.status(500).json({ message: error.message || 'Transfer failed' });
    }
};

export const getTransactionHistory = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user!.id;
        const account = await prisma.account.findUnique({ where: { userId } });
        
        if (!account) return res.status(404).json({ message: 'Account not found' });

        const transactions = await prisma.transaction.findMany({
            where: {
                OR: [
                    { senderAccountId: account.id },
                    { receiverAccountId: account.id }
                ]
            },
            orderBy: { createdAt: 'desc' }
        });

        return res.status(200).json({ transactions });
    } catch (error) {
        return res.status(500).json({ message: 'Internal Server Error' });
    }
};

export const getTransactionStatus = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user!.id;
        const reference = req.params.reference as string;

        const account = await prisma.account.findUnique({ where: { userId } });
        if (!account) return res.status(404).json({ message: 'Account not found' });

        const transaction = await prisma.transaction.findFirst({
            where: {
                reference,
                OR: [
                    { senderAccountId: account.id },
                    { receiverAccountId: account.id }
                ]
            }
        });

        if (!transaction) return res.status(404).json({ message: 'Transaction not found or unauthorized' });

        return res.status(200).json({ status: transaction.status, amount: transaction.amount, reference: transaction.reference });
    } catch (error) {
        return res.status(500).json({ message: 'Internal Server Error' });
    }
};
