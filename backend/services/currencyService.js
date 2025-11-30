const axios = require('axios');

const convertCurrency = async (amount, fromCurrency, toCurrency = 'INR') => {
  try {
    if (fromCurrency === toCurrency) {
      return amount;
    }

    // Using exchangerate-api.com (free tier)
    const response = await axios.get(
      `${process.env.CURRENCY_API_URL || 'https://api.exchangerate-api.com/v4/latest'}/${fromCurrency}`
    );

    if (response.data && response.data.rates) {
      const rate = response.data.rates[toCurrency];
      if (rate) {
        return parseFloat((amount * rate).toFixed(2));
      }
    }

    // Fallback: return original amount if conversion fails
    return amount;
  } catch (error) {
    console.error('Currency conversion error:', error.message);
    // Fallback: return original amount
    return amount;
  }
};

const getExchangeRate = async (fromCurrency, toCurrency = 'INR') => {
  try {
    if (fromCurrency === toCurrency) {
      return 1;
    }

    const response = await axios.get(
      `${process.env.CURRENCY_API_URL || 'https://api.exchangerate-api.com/v4/latest'}/${fromCurrency}`
    );

    if (response.data && response.data.rates) {
      return response.data.rates[toCurrency] || 1;
    }

    return 1;
  } catch (error) {
    console.error('Exchange rate error:', error.message);
    return 1;
  }
};

module.exports = { convertCurrency, getExchangeRate };

