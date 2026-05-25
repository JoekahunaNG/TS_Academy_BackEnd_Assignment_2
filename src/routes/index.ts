import { Router } from 'express';
import { onboardCustomer, loginCustomer } from '../controllers/auth';
import { createAccount, getBalance } from '../controllers/account';
import { transfer, doNameEnquiry, getTransactionHistory, getTransactionStatus } from '../controllers/transaction';
import { authenticate } from '../middlewares/auth';

const router = Router();

// Auth (No auth needed)
router.post('/auth/onboard', onboardCustomer);
router.post('/auth/login', loginCustomer);

// Accounts
router.post('/accounts', authenticate, createAccount);
router.get('/accounts/balance', authenticate, getBalance);

// Transactions
router.get('/transactions/name-enquiry/:accountNumber', authenticate, doNameEnquiry);
router.post('/transactions/transfer', authenticate, transfer);
router.get('/transactions', authenticate, getTransactionHistory);
router.get('/transactions/status/:reference', authenticate, getTransactionStatus);

export default router;
