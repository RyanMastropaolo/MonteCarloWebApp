/**
 * Monte Carlo Simulation Engine
 * Generates multiple price paths using geometric Brownian motion
 */

export function runMonteCarloSimulation({
  initialPrice,
  drift,
  volatility,
  tradingDays,
  numSimulations,
}) {
  const dt = 1 / 252; // Daily time step (assuming 252 trading days per year)
  const paths = [];
  
  for (let sim = 0; sim < numSimulations; sim++) {
    const path = [initialPrice];
    let price = initialPrice;
    
    for (let day = 1; day <= tradingDays; day++) {
      // Generate random shock using Box-Muller transform
      const u1 = Math.random();
      const u2 = Math.random();
      const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      
      // Geometric Brownian Motion formula
      // S(t+1) = S(t) * exp((drift - 0.5*volatility^2)*dt + volatility*sqrt(dt)*Z)
      const driftTerm = (drift - 0.5 * volatility * volatility) * dt;
      const diffusionTerm = volatility * Math.sqrt(dt) * z;
      price = price * Math.exp(driftTerm + diffusionTerm);
      
      path.push(price);
    }
    
    paths.push(path);
  }
  
  return paths;
}

export function calculateStatistics(paths, initialPrice) {
  const finalPrices = paths.map(path => path[path.length - 1]);
  const returns = finalPrices.map(price => (price - initialPrice) / initialPrice);
  
  // Mean
  const mean = finalPrices.reduce((a, b) => a + b, 0) / finalPrices.length;
  
  // Standard deviation
  const variance = finalPrices.reduce((sum, price) => sum + Math.pow(price - mean, 2), 0) / finalPrices.length;
  const stdDev = Math.sqrt(variance);
  
  // Percentiles
  const sorted = [...finalPrices].sort((a, b) => a - b);
  const p5 = sorted[Math.floor(sorted.length * 0.05)];
  const p25 = sorted[Math.floor(sorted.length * 0.25)];
  const p50 = sorted[Math.floor(sorted.length * 0.50)];
  const p75 = sorted[Math.floor(sorted.length * 0.75)];
  const p95 = sorted[Math.floor(sorted.length * 0.95)];
  
  // Probability of profit
  const profitableCount = finalPrices.filter(price => price > initialPrice).length;
  const probabilityOfProfit = (profitableCount / finalPrices.length) * 100;
  
  // Average return
  const avgReturn = returns.reduce((a, b) => a + b, 0) / returns.length;
  const avgReturnPercent = avgReturn * 100;
  
  return {
    mean,
    stdDev,
    min: Math.min(...finalPrices),
    max: Math.max(...finalPrices),
    p5,
    p25,
    p50,
    p75,
    p95,
    probabilityOfProfit,
    avgReturnPercent,
    finalPrices,
  };
}

