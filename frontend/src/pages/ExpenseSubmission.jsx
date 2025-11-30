import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { PhotoIcon } from '@heroicons/react/24/outline'

const ExpenseSubmission = () => {
  const navigate = useNavigate()
  const [formData, setFormData] = useState({
    category: '',
    amount: '',
    currency: 'INR',
    description: '',
    merchant: '',
    expense_date: new Date().toISOString().split('T')[0]
  })
  const [receipt, setReceipt] = useState(null)
  const [receiptPreview, setReceiptPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [ocrLoading, setOcrLoading] = useState(false)
  const [extractedData, setExtractedData] = useState(null)

  const categories = [
    'Travel',
    'Meals',
    'Accommodation',
    'Office Supplies',
    'Transportation',
    'Entertainment',
    'Utilities',
    'Other'
  ]

  const currencies = ['INR', 'USD', 'EUR', 'GBP', 'JPY', 'AUD']

  const handleFileChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      setReceipt(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setReceiptPreview(reader.result)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleOcrExtract = async () => {
    if (!receipt) {
      setError('Please select a receipt first')
      return
    }

    setOcrLoading(true)
    setError('')

    try {
      const formData = new FormData()
      formData.append('receipt', receipt)

      const response = await axios.post('http://localhost:5000/api/expenses/ocr', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })

      if (response.data.extracted_data) {
        const data = response.data.extracted_data
        setExtractedData(data)
        
        // Auto-fill form with extracted data
        if (data.amount) {
          setFormData(prev => ({ ...prev, amount: data.amount.toString() }))
        }
        if (data.merchant) {
          setFormData(prev => ({ ...prev, merchant: data.merchant }))
        }
        if (data.date) {
          setFormData(prev => ({ ...prev, expense_date: data.date }))
        }
      }
    } catch (error) {
      console.error('OCR error:', error)
      setError('Failed to extract data from receipt. Please fill manually.')
    } finally {
      setOcrLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const submitFormData = new FormData()
      submitFormData.append('category', formData.category)
      submitFormData.append('amount', formData.amount)
      submitFormData.append('currency', formData.currency)
      submitFormData.append('description', formData.description)
      submitFormData.append('merchant', formData.merchant)
      submitFormData.append('expense_date', formData.expense_date)
      if (receipt) {
        submitFormData.append('receipt', receipt)
      }

      const response = await axios.post('http://localhost:5000/api/expenses', submitFormData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })

      if (response.data.expense) {
        alert(`Expense submitted successfully! Status: ${response.data.expense.status}`)
        navigate('/dashboard')
      } else {
        navigate('/dashboard')
      }
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to submit expense')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold text-coastal-800 mb-6">Submit New Expense</h1>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-coastal-200 shadow-sm space-y-6">
        {/* Receipt Upload */}
        <div>
          <label className="block text-sm font-medium text-coastal-700 mb-2">
            Receipt (Optional)
          </label>
          <div className="mt-2 flex items-center space-x-4">
            <div className="flex-1">
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-coastal-300 border-dashed rounded-lg cursor-pointer bg-coastal-50 hover:bg-coastal-100 transition">
                {receiptPreview ? (
                  <img src={receiptPreview} alt="Receipt preview" className="h-full w-full object-contain rounded-lg" />
                ) : (
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <PhotoIcon className="w-10 h-10 text-coastal-400 mb-2" />
                    <p className="text-sm text-coastal-600">Click to upload receipt</p>
                  </div>
                )}
                <input
                  type="file"
                  className="hidden"
                  accept="image/*,application/pdf"
                  onChange={handleFileChange}
                />
              </label>
            </div>
            {receipt && (
              <button
                type="button"
                onClick={handleOcrExtract}
                disabled={ocrLoading}
                className="px-4 py-2 bg-coastal-600 text-white rounded-lg hover:bg-coastal-700 transition-colors disabled:opacity-50"
              >
                {ocrLoading ? 'Extracting...' : 'Extract Data'}
              </button>
            )}
          </div>
          {extractedData && (
            <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700">
              Data extracted from receipt! Please verify the fields below.
            </div>
          )}
        </div>

        {/* Category */}
        <div>
          <label htmlFor="category" className="block text-sm font-medium text-coastal-700 mb-2">
            Category *
          </label>
          <select
            id="category"
            value={formData.category}
            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            required
            className="w-full px-4 py-3 border border-coastal-300 rounded-lg focus:ring-2 focus:ring-coastal-500 focus:border-transparent outline-none"
          >
            <option value="">Select category</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        {/* Amount and Currency */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="amount" className="block text-sm font-medium text-coastal-700 mb-2">
              Amount *
            </label>
            <input
              id="amount"
              type="number"
              step="0.01"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              required
              className="w-full px-4 py-3 border border-coastal-300 rounded-lg focus:ring-2 focus:ring-coastal-500 focus:border-transparent outline-none"
              placeholder="0.00"
            />
          </div>
          <div>
            <label htmlFor="currency" className="block text-sm font-medium text-coastal-700 mb-2">
              Currency *
            </label>
            <select
              id="currency"
              value={formData.currency}
              onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
              required
              className="w-full px-4 py-3 border border-coastal-300 rounded-lg focus:ring-2 focus:ring-coastal-500 focus:border-transparent outline-none"
            >
              {currencies.map(curr => (
                <option key={curr} value={curr}>{curr}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Merchant */}
        <div>
          <label htmlFor="merchant" className="block text-sm font-medium text-coastal-700 mb-2">
            Merchant/Vendor
          </label>
          <input
            id="merchant"
            type="text"
            value={formData.merchant}
            onChange={(e) => setFormData({ ...formData, merchant: e.target.value })}
            className="w-full px-4 py-3 border border-coastal-300 rounded-lg focus:ring-2 focus:ring-coastal-500 focus:border-transparent outline-none"
            placeholder="Store or vendor name"
          />
        </div>

        {/* Date */}
        <div>
          <label htmlFor="expense_date" className="block text-sm font-medium text-coastal-700 mb-2">
            Expense Date *
          </label>
          <input
            id="expense_date"
            type="date"
            value={formData.expense_date}
            onChange={(e) => setFormData({ ...formData, expense_date: e.target.value })}
            required
            className="w-full px-4 py-3 border border-coastal-300 rounded-lg focus:ring-2 focus:ring-coastal-500 focus:border-transparent outline-none"
          />
        </div>

        {/* Description */}
        <div>
          <label htmlFor="description" className="block text-sm font-medium text-coastal-700 mb-2">
            Description
          </label>
          <textarea
            id="description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            rows={4}
            className="w-full px-4 py-3 border border-coastal-300 rounded-lg focus:ring-2 focus:ring-coastal-500 focus:border-transparent outline-none"
            placeholder="Additional details about this expense..."
          />
        </div>

        {/* Submit Button */}
        <div className="flex space-x-4">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 bg-coastal-600 text-white py-3 rounded-lg font-medium hover:bg-coastal-700 transition-colors disabled:opacity-50"
          >
            {loading ? 'Submitting...' : 'Submit Expense'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="px-6 py-3 border border-coastal-300 text-coastal-700 rounded-lg hover:bg-coastal-50 transition-colors"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}

export default ExpenseSubmission

