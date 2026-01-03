import React, { useState, useEffect, useRef } from 'react';
import { fetchStockData } from './utils/yahooFinance';
import { runMonteCarloSimulation, calculateStatistics } from './utils/monteCarlo';
import StatBlock from './components/StatBlock';
import Slider from './components/Slider';
import Tooltip from './components/Tooltip';
import SimulationChart from './components/SimulationChart';
import ExportButton from './components/ExportButton';

const VARIABLE_DEFINITIONS = {
  currentPrice: {
    title: 'Current Price',
    description: 'The most recent closing price of the stock from Yahoo Finance. This represents the market value of one share at the time of data retrieval.',
  },
  drift: {
    title: 'Drift',
    description: 'The expected annual return rate of the stock, calculated from historical data. It represents the average rate at which the stock price is expected to change over time. Positive drift indicates upward trend, negative indicates downward trend.',
  },
  volatility: {
    title: 'Volatility',
    description: 'A measure of how much the stock price fluctuates over time, expressed as annualized standard deviation of returns. Higher volatility means greater price swings. Calculated from historical price movements.',
  },
  initialPrice: {
    title: 'Initial Price',
    description: 'The starting price for the Monte Carlo simulation. By default, this is the current stock price, but you can override it to test different scenarios.',
  },
  tradingDays: {
    title: 'Trading Days',
    description: 'The number of trading days (excluding weekends and holidays) to simulate into the future. Typically 252 trading days equals one calendar year.',
  },
  numSimulations: {
    title: 'Number of Simulations',
    description: 'The number of independent price paths to generate. More simulations provide more accurate statistical results but require more computation. Typically 1000-10000 simulations are used.',
  },
};

function App() {
  const [ticker, setTicker] = useState('AAPL');
  const [tickerInput, setTickerInput] = useState('AAPL');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [stockData, setStockData] = useState(null);
  
  // Simulation parameters
  const [initialPrice, setInitialPrice] = useState(null);
  const [drift, setDrift] = useState(null); // Allow null for empty input
  const [volatility, setVolatility] = useState(null); // Allow null for empty input
  const [tradingDays, setTradingDays] = useState(252);
  const [numSimulations, setNumSimulations] = useState(1000);
  
  // Simulation results
  const [paths, setPaths] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [isChartExpanded, setIsChartExpanded] = useState(false);
  const [modalChartHeight, setModalChartHeight] = useState(800);
  
  const chartRef = useRef(null);

  // Function to load stock data from Yahoo Finance
  const loadStockData = async (tickerToLoad) => {
    if (!tickerToLoad) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const data = await fetchStockData(tickerToLoad);
      setStockData(data);
      setInitialPrice(Math.round(data.currentPrice * 100) / 100);
      // Convert from decimal to percentage for display, rounded to 2 decimals
      setDrift(Math.round((data.drift * 100) * 100) / 100);
      setVolatility(Math.round((data.volatility * 100) * 100) / 100);
      setTicker(tickerToLoad);
    } catch (err) {
      // Provide user-friendly error messages
      let errorMessage = err.message;
      if (err.message.includes('CORS') || err.message.includes('Failed to fetch')) {
        errorMessage = `Unable to fetch data for ${tickerToLoad}. This may be due to network restrictions. Please try again or check your internet connection.`;
      } else if (err.message.includes('No data found')) {
        errorMessage = `No data found for ticker "${tickerToLoad}". Please verify the ticker symbol is correct.`;
      } else if (err.message.includes('Insufficient data')) {
        errorMessage = `Insufficient historical data for ${tickerToLoad}. Please try a different ticker.`;
      }
      setError(errorMessage);
      setStockData(null);
      console.error('Error loading stock data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Auto-load AAPL on initial mount
  useEffect(() => {
    // Only load on initial mount if we don't have data yet
    const shouldLoad = ticker === 'AAPL' && !stockData && !loading;
    if (shouldLoad) {
      loadStockData('AAPL').catch(err => {
        console.error('Failed to load initial stock data:', err);
        // Don't crash the app, just log the error
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run on mount

  // Run simulation when parameters change
  useEffect(() => {
    if (initialPrice === null || initialPrice <= 0) return;
    // Validate all parameters before running
    if (drift === null || isNaN(drift)) return;
    if (volatility === null || isNaN(volatility)) return;
    if (tradingDays === null || tradingDays < 1) return;
    if (numSimulations === null || numSimulations < 100) return;
    
    const simulationPaths = runMonteCarloSimulation({
      initialPrice,
      drift: drift / 100, // Convert percentage to decimal
      volatility: volatility / 100, // Convert percentage to decimal
      tradingDays,
      numSimulations,
    });
    
    setPaths(simulationPaths);
    const stats = calculateStatistics(simulationPaths, initialPrice);
    setStatistics(stats);
  }, [initialPrice, drift, volatility, tradingDays, numSimulations]);

  const handleTickerSubmit = async (e) => {
    e.preventDefault();
    const newTicker = tickerInput.toUpperCase().trim();
    if (newTicker) {
      await loadStockData(newTicker);
    }
  };

  const formatCurrency = (value) => {
    if (value == null || isNaN(value)) return '$0.00';
    return `$${Number(value).toFixed(2)}`;
  };
  const formatPercent = (value) => {
    if (value == null || isNaN(value)) return '0.00%';
    return `${Number(value).toFixed(2)}%`;
  };
  const formatNumber = (value) => {
    if (value == null || isNaN(value)) return '0';
    return Number(value).toLocaleString();
  };

  // Handle ESC key to close modal
  useEffect(() => {
    const handleEsc = (event) => {
      if (event.key === 'Escape' && isChartExpanded) {
        setIsChartExpanded(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isChartExpanded]);

  // Calculate modal chart height based on viewport
  useEffect(() => {
    if (isChartExpanded) {
      const calculateHeight = () => {
        // Reserve space for header (150px) and padding (48px)
        const height = Math.max(600, window.innerHeight * 0.75);
        setModalChartHeight(height);
      };
      calculateHeight();
      window.addEventListener('resize', calculateHeight);
      return () => window.removeEventListener('resize', calculateHeight);
    }
  }, [isChartExpanded]);

  return (
    <div className="min-h-screen bg-background-primary">
      <div className="max-w-[1440px] mx-auto p-6">
        {/* Header */}
        <header className="flex justify-between items-center mb-6">
          <h1 className="text-[32px] font-bold text-text-primary">
            Monte Carlo Stock Simulator
          </h1>
        </header>

        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* Sidebar */}
          <aside className="w-full lg:w-[380px] lg:flex-shrink-0 flex flex-col gap-6">
            {/* Stock Input Card */}
            <div className="card">
              <h2 className="text-[24px] font-semibold text-text-primary mb-4">
                Stock Selection
              </h2>
              <form onSubmit={handleTickerSubmit} className="flex flex-col gap-3">
                <div>
                  <label className="block text-sm text-text-label mb-2">
                    Stock Ticker
                  </label>
                  <input
                    type="text"
                    value={tickerInput}
                    onChange={(e) => setTickerInput(e.target.value.toUpperCase())}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !loading && tickerInput.trim()) {
                        e.preventDefault();
                        const newTicker = tickerInput.toUpperCase().trim();
                        loadStockData(newTicker);
                      }
                    }}
                    placeholder="e.g., AAPL, MSFT, GOOGL"
                    className="input-field w-full focus:outline-none focus:ring-2 focus:ring-interactive-buttonPrimary focus:ring-offset-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    required
                    disabled={loading}
                  />
                </div>
                <button 
                  type="submit" 
                  className="btn-primary hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-interactive-buttonPrimary"
                  disabled={loading || !tickerInput.trim()}
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Loading...
                    </>
                  ) : (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                      Load Stock Data
                    </>
                  )}
                </button>
              </form>
              {loading && (
                <p className="text-sm text-text-secondary mt-3">Loading...</p>
              )}
              {error && (
                <p className="text-sm text-data-negative mt-3">{error}</p>
              )}
            </div>

            {/* Calculated Parameters Card */}
            {stockData && (
              <div className="card">
                <h2 className="text-[24px] font-semibold text-text-primary mb-4">
                  Calculated Parameters
                </h2>
                <div className="flex flex-col">
                  <div className="label-value-pair">
                    <Tooltip content={VARIABLE_DEFINITIONS.currentPrice.description}>
                      <span className="text-base text-text-secondary cursor-help">Current Price</span>
                    </Tooltip>
                    <span className="text-lg font-semibold text-text-primary">
                      {formatCurrency(stockData.currentPrice)}
                    </span>
                  </div>
                  <div className="label-value-pair">
                    <Tooltip content={VARIABLE_DEFINITIONS.drift.description}>
                      <span className="text-base text-text-secondary cursor-help">Drift (Annual %)</span>
                    </Tooltip>
                    <span className="text-lg font-semibold text-text-primary">
                      {drift !== null && !isNaN(drift) ? formatPercent(drift) : '—'}
                    </span>
                  </div>
                  <div className="label-value-pair">
                    <Tooltip content={VARIABLE_DEFINITIONS.volatility.description}>
                      <span className="text-base text-text-secondary cursor-help">Volatility (Annual %)</span>
                    </Tooltip>
                    <span className="text-lg font-semibold text-text-primary">
                      {volatility !== null && !isNaN(volatility) ? formatPercent(volatility) : '—'}
                    </span>
                  </div>
                  <div className="label-value-pair border-b-0">
                    <Tooltip content={VARIABLE_DEFINITIONS.initialPrice.description}>
                      <span className="text-base text-text-secondary cursor-help">Initial Price</span>
                    </Tooltip>
                    <span className="text-lg font-semibold text-text-primary">
                      {initialPrice ? formatCurrency(initialPrice) : '—'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Parameters Card */}
            <div className="card">
              <h2 className="text-[24px] font-semibold text-text-primary mb-4">
                Simulation Parameters
              </h2>
              <div className="flex flex-col gap-6">
                {stockData && (
                  <>
                    <div className="flex flex-col gap-2">
                      <Tooltip content={VARIABLE_DEFINITIONS.drift.description}>
                        <label className="text-base text-text-secondary font-normal cursor-help">
                          Drift (Annual %)
                        </label>
                      </Tooltip>
                      <input
                        type="number"
                        value={drift === null || drift === undefined ? '' : drift}
                        onChange={(e) => {
                          const inputVal = e.target.value;
                          if (inputVal === '' || inputVal === null) {
                            setDrift(null);
                          } else {
                            const numVal = Number(inputVal);
                            if (!isNaN(numVal)) {
                              setDrift(numVal);
                            }
                          }
                        }}
                        onBlur={(e) => {
                          const inputVal = e.target.value;
                          if (inputVal === '' || inputVal === null || isNaN(Number(inputVal))) {
                            // Allow empty value to persist
                            setDrift(null);
                          } else {
                            // Round to 2 decimals on blur
                            const numValue = Number(inputVal);
                            const rounded = Math.round(numValue * 100) / 100;
                            setDrift(rounded);
                          }
                        }}
                        step="0.01"
                        className="input-field w-full focus:outline-none focus:ring-2 focus:ring-interactive-buttonPrimary focus:ring-offset-2 transition-all"
                      />
                    </div>

                    <div className="flex flex-col gap-2">
                      <Tooltip content={VARIABLE_DEFINITIONS.volatility.description}>
                        <label className="text-base text-text-secondary font-normal cursor-help">
                          Volatility (Annual %)
                        </label>
                      </Tooltip>
                      <input
                        type="number"
                        value={volatility === null || volatility === undefined ? '' : volatility}
                        onChange={(e) => {
                          const inputVal = e.target.value;
                          if (inputVal === '' || inputVal === null) {
                            setVolatility(null);
                          } else {
                            const numVal = Number(inputVal);
                            if (!isNaN(numVal)) {
                              setVolatility(numVal);
                            }
                          }
                        }}
                        onBlur={(e) => {
                          const inputVal = e.target.value;
                          if (inputVal === '' || inputVal === null || isNaN(Number(inputVal))) {
                            // Allow empty value to persist
                            setVolatility(null);
                          } else {
                            // Round to 2 decimals on blur
                            const numValue = Number(inputVal);
                            const rounded = Math.round(numValue * 100) / 100;
                            setVolatility(rounded);
                          }
                        }}
                        step="0.01"
                        className="input-field w-full focus:outline-none focus:ring-2 focus:ring-interactive-buttonPrimary focus:ring-offset-2 transition-all"
                      />
                    </div>
                  </>
                )}

                <div className="flex flex-col gap-2">
                  <Tooltip content={VARIABLE_DEFINITIONS.initialPrice.description}>
                    <label className="text-base text-text-secondary font-normal cursor-help">
                      Initial Price Override ($)
                    </label>
                  </Tooltip>
                  <input
                    type="number"
                    value={initialPrice === null || initialPrice === undefined ? '' : initialPrice}
                    onChange={(e) => {
                      const inputVal = e.target.value;
                      if (inputVal === '' || inputVal === null) {
                        setInitialPrice(null);
                      } else {
                        const numVal = Number(inputVal);
                        if (!isNaN(numVal)) {
                          setInitialPrice(numVal);
                        }
                      }
                    }}
                    onBlur={(e) => {
                      const inputVal = e.target.value;
                      if (inputVal === '' || inputVal === null || isNaN(Number(inputVal))) {
                        // Allow empty value to persist
                        setInitialPrice(null);
                      } else {
                        const numValue = Number(inputVal);
                        if (numValue <= 0) {
                          // If invalid (<= 0), set to null
                          setInitialPrice(null);
                        } else {
                          // Round to 2 decimals on blur
                          const rounded = Math.round(numValue * 100) / 100;
                          setInitialPrice(rounded);
                        }
                      }
                    }}
                    step="0.01"
                    min="0.01"
                    className="input-field w-full focus:outline-none focus:ring-2 focus:ring-interactive-buttonPrimary focus:ring-offset-2 transition-all"
                    placeholder={stockData ? formatCurrency(stockData.currentPrice) : 'Enter price'}
                  />
                </div>

                <Slider
                  label="Trading Days"
                  value={tradingDays}
                  onChange={setTradingDays}
                  min={1}
                  max={1000}
                  step={1}
                  formatValue={formatNumber}
                  tooltipContent={VARIABLE_DEFINITIONS.tradingDays.description}
                  showInput={true}
                />

                <Slider
                  label="Number of Simulations"
                  value={numSimulations}
                  onChange={setNumSimulations}
                  min={100}
                  max={10000}
                  step={100}
                  formatValue={formatNumber}
                  tooltipContent={VARIABLE_DEFINITIONS.numSimulations.description}
                  showInput={true}
                />

                <button
                  onClick={() => {
                    // Validate all parameters before running simulation
                    if (initialPrice && initialPrice > 0 && drift !== null && !isNaN(drift) && volatility !== null && !isNaN(volatility) && tradingDays !== null && tradingDays >= 1 && numSimulations !== null && numSimulations >= 100) {
                      const simulationPaths = runMonteCarloSimulation({
                        initialPrice,
                        drift: drift / 100,
                        volatility: volatility / 100,
                        tradingDays,
                        numSimulations,
                      });
                      setPaths(simulationPaths);
                      const stats = calculateStatistics(simulationPaths, initialPrice);
                      setStatistics(stats);
                    }
                  }}
                  className="btn-primary hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-interactive-buttonPrimary"
                  disabled={!initialPrice || initialPrice <= 0 || !stockData || drift === null || isNaN(drift) || volatility === null || isNaN(volatility) || tradingDays === null || tradingDays < 1 || numSimulations === null || numSimulations < 100}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Run Simulation
                </button>
              </div>
            </div>

            {/* Parameters Display Card */}
            {stockData && (
              <div className="card">
                <h2 className="text-[24px] font-semibold text-text-primary mb-4">
                  Current Parameters
                </h2>
                <div className="flex flex-col">
                  <div className="label-value-pair">
                    <span className="text-base text-text-secondary">Ticker</span>
                    <span className="text-lg font-semibold text-text-primary">{stockData.ticker}</span>
                  </div>
                  <div className="label-value-pair">
                    <span className="text-base text-text-secondary">Initial Price</span>
                    <span className="text-lg font-semibold text-text-primary">{formatCurrency(initialPrice)}</span>
                  </div>
                  <div className="label-value-pair">
                    <span className="text-base text-text-secondary">Drift</span>
                    <span className="text-lg font-semibold text-text-primary">{drift !== null && !isNaN(drift) ? formatPercent(drift) : '—'}</span>
                  </div>
                  <div className="label-value-pair">
                    <span className="text-base text-text-secondary">Volatility</span>
                    <span className="text-lg font-semibold text-text-primary">{volatility !== null && !isNaN(volatility) ? formatPercent(volatility) : '—'}</span>
                  </div>
                  <div className="label-value-pair">
                    <span className="text-base text-text-secondary">Trading Days</span>
                    <span className="text-lg font-semibold text-text-primary">{tradingDays !== null ? formatNumber(tradingDays) : '—'}</span>
                  </div>
                  <div className="label-value-pair border-b-0">
                    <span className="text-base text-text-secondary">Simulations</span>
                    <span className="text-lg font-semibold text-text-primary">{numSimulations !== null ? formatNumber(numSimulations) : '—'}</span>
                  </div>
                </div>
              </div>
            )}
          </aside>

          {/* Main Content */}
          <main className="flex-1 lg:min-w-0 flex flex-col gap-6">
            {/* Chart */}
            {paths.length > 0 && (
              <div 
                className="card cursor-pointer hover:shadow-lg transition-shadow" 
                ref={chartRef} 
                style={{ padding: '32px' }}
                onClick={() => setIsChartExpanded(true)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setIsChartExpanded(true);
                  }
                }}
                aria-label="Click to expand chart"
              >
                <div className="flex items-center justify-between mb-1">
                  <h2 className="text-[24px] font-semibold text-text-primary">
                    Monte Carlo Simulation Results
                  </h2>
                  <svg 
                    xmlns="http://www.w3.org/2000/svg" 
                    className="h-5 w-5 text-text-secondary" 
                    fill="none" 
                    viewBox="0 0 24 24" 
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v6m3-3H7" />
                  </svg>
                </div>
                <p className="text-base text-text-secondary mb-2">
                  {numSimulations} simulated price paths over {tradingDays} trading days
                </p>
                <p className="text-sm text-text-secondary mb-2 italic">
                  Click to expand and view full chart
                </p>
                <p className="text-xs text-text-secondary mb-2 italic">
                  Scroll or pinch to zoom in/out; click and drag to pan
                </p>
                <div style={{ marginTop: '32px', marginBottom: '16px' }}>
                  <SimulationChart
                    paths={paths}
                    initialPrice={initialPrice}
                    tradingDays={tradingDays}
                  />
                </div>
              </div>
            )}

            {/* Statistics Grid */}
            {statistics && (
              <div className="card">
                <h2 className="text-[24px] font-semibold text-text-primary mb-4">
                  Statistical Summary
                </h2>
                <div className="grid grid-cols-2 gap-4">
                  <StatBlock
                    label="Mean Final Price"
                    value={statistics.mean}
                    variant="blue"
                    formatValue={formatCurrency}
                  />
                  <StatBlock
                    label="Minimum Price"
                    value={statistics.min}
                    variant="red"
                    formatValue={formatCurrency}
                  />
                  <StatBlock
                    label="Maximum Price"
                    value={statistics.max}
                    variant="green"
                    formatValue={formatCurrency}
                  />
                  <StatBlock
                    label="5th Percentile"
                    value={statistics.p5}
                    variant="purple"
                    formatValue={formatCurrency}
                  />
                  <StatBlock
                    label="25th Percentile"
                    value={statistics.p25}
                    variant="purple"
                    formatValue={formatCurrency}
                  />
                  <StatBlock
                    label="Median (50th)"
                    value={statistics.p50}
                    variant="purple"
                    formatValue={formatCurrency}
                  />
                  <StatBlock
                    label="75th Percentile"
                    value={statistics.p75}
                    variant="purple"
                    formatValue={formatCurrency}
                  />
                  <StatBlock
                    label="95th Percentile"
                    value={statistics.p95}
                    variant="purple"
                    formatValue={formatCurrency}
                  />
                  <StatBlock
                    label="Probability of Profit"
                    value={statistics.probabilityOfProfit}
                    variant={statistics.probabilityOfProfit >= 50 ? 'green' : 'red'}
                    formatValue={(v) => `${v.toFixed(2)}%`}
                  />
                  <StatBlock
                    label="Average Return"
                    value={statistics.avgReturnPercent}
                    variant={statistics.avgReturnPercent >= 0 ? 'green' : 'red'}
                    formatValue={formatPercent}
                  />
                </div>
              </div>
            )}

            {/* Export Button */}
            {statistics && paths.length > 0 && (
              <div className="card">
                <ExportButton
                  chartRef={chartRef}
                  statistics={statistics}
                  ticker={ticker}
                  parameters={{
                    initialPrice,
                    drift,
                    volatility,
                    tradingDays,
                    numSimulations,
                  }}
                />
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Expanded Chart Modal */}
      {isChartExpanded && paths.length > 0 && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-75 p-4"
          onClick={(e) => {
            // Close modal when clicking the backdrop
            if (e.target === e.currentTarget) {
              setIsChartExpanded(false);
            }
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
        >
          <div 
            className="bg-background-card rounded-card shadow-xl w-full max-w-7xl max-h-[95vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div>
                <h2 
                  id="modal-title"
                  className="text-[28px] font-semibold text-text-primary"
                >
                  Monte Carlo Simulation Results
                </h2>
                <p className="text-base text-text-secondary mt-1">
                  {numSimulations} simulated price paths over {tradingDays} trading days
                </p>
              </div>
              <button
                onClick={() => setIsChartExpanded(false)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-interactive-buttonPrimary focus:ring-offset-2"
                aria-label="Close expanded chart"
              >
                <svg 
                  xmlns="http://www.w3.org/2000/svg" 
                  className="h-6 w-6 text-text-primary" 
                  fill="none" 
                  viewBox="0 0 24 24" 
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-auto p-6">
              <div style={{ height: modalChartHeight }}>
                <SimulationChart
                  paths={paths}
                  initialPrice={initialPrice}
                  tradingDays={tradingDays}
                  height={modalChartHeight}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

