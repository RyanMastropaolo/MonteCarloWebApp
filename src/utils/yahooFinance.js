/**
 * Yahoo Finance API utility
 * Fetches stock data for Monte Carlo simulation
 * Uses CORS proxy to bypass browser CORS restrictions
 */

export async function fetchStockData(ticker) {
  try {
    // Using Yahoo Finance API with CORS proxy
    const yahooUrl = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker.toUpperCase()}?interval=1d&range=1y`;
    
    // Try multiple CORS proxy services as fallback
    const proxies = [
      `https://api.allorigins.win/get?url=${encodeURIComponent(yahooUrl)}`,
      `https://corsproxy.io/?${encodeURIComponent(yahooUrl)}`,
      `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(yahooUrl)}`,
    ];
    
    let data = null;
    let lastError = null;
    
    // Helper function to fetch with timeout
    const fetchWithTimeout = (url, timeout = 10000) => {
      return Promise.race([
        fetch(url, {
          method: 'GET',
          headers: {
            'Accept': 'application/json',
          },
        }),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Request timeout')), timeout)
        ),
      ]);
    };
    
    // Try each proxy until one works
    for (const proxyUrl of proxies) {
      try {
        const response = await fetchWithTimeout(proxyUrl, 10000);
        
        if (!response.ok) {
          throw new Error(`Proxy returned status ${response.status}`);
        }
        
        const result = await response.json();
        
        // Handle allorigins.win format
        if (result.contents) {
          data = JSON.parse(result.contents);
        } else if (result.statusCode === 200 && result.body) {
          // Handle codetabs format
          data = JSON.parse(result.body);
        } else {
          // Handle direct response
          data = result;
        }
        
        // Validate we got valid data
        if (data && data.chart) {
          break; // Success, exit loop
        } else {
          throw new Error('Invalid data format from proxy');
        }
      } catch (err) {
        lastError = err;
        console.warn(`Proxy failed, trying next...`, err);
        continue;
      }
    }
    
    // If all proxies failed, try direct request (may work in some environments)
    if (!data) {
      try {
        const response = await fetch(yahooUrl, {
          method: 'GET',
          headers: {
            'Accept': 'application/json',
          },
        });
        
        if (!response.ok) {
          throw new Error(`Direct request failed with status ${response.status}`);
        }
        
        data = await response.json();
      } catch (directError) {
        throw new Error(`Failed to fetch data for ${ticker}. All methods failed. Please check your internet connection or try again later.`);
      }
    }
    
    if (!data.chart || !data.chart.result || data.chart.result.length === 0) {
      throw new Error(`No data found for ticker ${ticker}`);
    }
    
    const result = data.chart.result[0];
    const quotes = result.indicators.quote[0];
    const timestamps = result.timestamp;
    
    // Calculate returns and statistics
    const closes = quotes.close.filter(price => price !== null && price > 0);
    
    if (closes.length < 2) {
      throw new Error(`Insufficient data for ${ticker}. Need at least 2 data points.`);
    }
    
    const currentPrice = closes[closes.length - 1];
    
    // Calculate daily returns
    const returns = [];
    for (let i = 1; i < closes.length; i++) {
      if (closes[i] !== null && closes[i - 1] !== null && closes[i] > 0 && closes[i - 1] > 0) {
        returns.push(Math.log(closes[i] / closes[i - 1]));
      }
    }
    
    if (returns.length === 0) {
      throw new Error(`Could not calculate returns for ${ticker}. Invalid price data.`);
    }
    
    // Calculate drift (mean return)
    const meanReturn = returns.reduce((a, b) => a + b, 0) / returns.length;
    const drift = meanReturn;
    
    // Calculate volatility (standard deviation of returns)
    const variance = returns.reduce((sum, ret) => sum + Math.pow(ret - meanReturn, 2), 0) / returns.length;
    const volatility = Math.sqrt(variance);
    
    // Annualize volatility (assuming 252 trading days per year)
    const annualizedVolatility = volatility * Math.sqrt(252);
    
    return {
      ticker: ticker.toUpperCase(),
      currentPrice,
      drift: drift * 252, // Annualized drift
      volatility: annualizedVolatility,
      historicalData: closes,
      timestamps: timestamps.slice(-closes.length),
    };
  } catch (error) {
    console.error('Error fetching stock data:', error);
    throw error;
  }
}

