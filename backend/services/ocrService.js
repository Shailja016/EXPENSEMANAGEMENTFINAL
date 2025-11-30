const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');

const extractReceiptData = async (receiptPath) => {
  try {
    // Using OCR.space API (free tier available)
    // Alternative: You can use Tesseract.js for local OCR
    const formData = new FormData();
    formData.append('file', fs.createReadStream(receiptPath));
    formData.append('apikey', process.env.OCR_API_KEY || 'helloworld');
    formData.append('language', 'eng');
    formData.append('isOverlayRequired', 'false');

    const response = await axios.post(
      process.env.OCR_API_URL || 'https://api.ocr.space/parse/image',
      formData,
      {
        headers: formData.getHeaders()
      }
    );

    if (response.data.OCRExitCode === 1) {
      const parsedText = response.data.ParsedResults[0].ParsedText;
      
      // Extract amount, date, and merchant from parsed text
      const extractedData = parseReceiptText(parsedText);
      return extractedData;
    }

    return null;
  } catch (error) {
    console.error('OCR Error:', error.message);
    // Fallback: return null and let user fill manually
    return null;
  }
};

const parseReceiptText = (text) => {
  const data = {
    amount: null,
    date: null,
    merchant: null
  };

  // Extract amount (look for currency patterns)
  const amountRegex = /(?:USD|EUR|INR|₹|\$|€)\s*(\d+[.,]\d{2})/gi;
  const amountMatch = text.match(amountRegex);
  if (amountMatch) {
    data.amount = parseFloat(amountMatch[0].replace(/[^\d.,]/g, '').replace(',', '.'));
  }

  // Extract date (common date formats)
  const dateRegex = /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/g;
  const dateMatch = text.match(dateRegex);
  if (dateMatch) {
    data.date = dateMatch[0];
  }

  // Extract merchant (usually first line or after "Merchant:")
  const lines = text.split('\n').filter(line => line.trim().length > 0);
  if (lines.length > 0) {
    data.merchant = lines[0].substring(0, 100);
  }

  return data;
};

module.exports = { extractReceiptData, parseReceiptText };

