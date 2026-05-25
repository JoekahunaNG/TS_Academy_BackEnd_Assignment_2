import axios from 'axios';
import dotenv from 'dotenv';
dotenv.config();

const BASE_URL = process.env.NIBSS_BASE_URL || 'https://nibssbyphoenix.onrender.com';
let token: string | null = null;

// Function to authenticate and cache token
export const getAuthToken = async () => {
    if (token) return token;
    
    try {
        const response = await axios.post(`${BASE_URL}/api/auth/token`, {
            apiKey: process.env.NIBSS_API_KEY,
            apiSecret: process.env.NIBSS_API_SECRET
        });
        token = response.data.token;
        return token;
    } catch (error) {
        console.error("Failed to fetch NIBSS token:", error);
        throw new Error("External API Authentication failed");
    }
};

const getHeaders = async () => {
    const t = await getAuthToken();
    return { Authorization: `Bearer ${t}` };
};

export const validateBvn = async (bvn: string) => {
    try {
        const response = await axios.post(`${BASE_URL}/api/validateBvn`, { bvn });
        return response.data;
    } catch (error: any) {
        throw new Error(error.response?.data?.message || "BVN Validation Failed");
    }
};

export const validateNin = async (nin: string) => {
    try {
        const response = await axios.post(`${BASE_URL}/api/validateNin`, { nin });
        return response.data;
    } catch (error: any) {
        throw new Error(error.response?.data?.message || "NIN Validation Failed");
    }
};

export const nameEnquiry = async (accountNumber: string) => {
    try {
        const headers = await getHeaders();
        const response = await axios.get(`${BASE_URL}/api/account/name-enquiry/${accountNumber}`, { headers });
        return response.data;
    } catch (error: any) {
        throw new Error(error.response?.data?.message || "Name enquiry failed");
    }
};

export const interBankTransfer = async (from: string, to: string, amount: string) => {
    try {
        const headers = await getHeaders();
        const response = await axios.post(`${BASE_URL}/api/transfer`, {
            from, to, amount
        }, { headers });
        return response.data;
    } catch (error: any) {
        throw new Error(error.response?.data?.message || "Inter-bank transfer failed");
    }
};

export const createAccountExternal = async (kycType: string, kycID: string, dob: string) => {
    try {
        const headers = await getHeaders();
        const response = await axios.post(`${BASE_URL}/api/account/create`, {
            kycType, kycID, dob
        }, { headers });
        return response.data;
    } catch (error: any) {
        throw new Error(error.response?.data?.message || "External Account Creation Failed");
    }
};
