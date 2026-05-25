import axios from 'axios';

async function fetchCredentials() {
  try {
    const response = await axios.post('https://nibssbyphoenix.onrender.com/api/fintech/onboard', {
      email: 'ajose@example.com', // Using a generic email, user can update if needed
      name: 'AntigravityBank'
    });
    
    console.log('Credentials successfully fetched:');
    console.log(response.data);
  } catch (error: any) {
    console.error('Failed to fetch credentials:', error.response?.data || error.message);
  }
}

fetchCredentials();
