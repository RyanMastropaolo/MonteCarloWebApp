import React, { useMemo, useState, useRef, useCallback } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';

// Custom Tooltip Component
const CustomTooltip = ({ active, payload, label, pathColors }) => {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  // Separate average from individual paths
  const averageData = payload.find(item => item.dataKey === 'average');
  const pathData = payload.filter(item => item.dataKey !== 'average').sort((a, b) => b.value - a.value);

  // Calculate statistics
  const values = pathData.map(item => item.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const avg = values.reduce((sum, val) => sum + val, 0) / values.length;

  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-xl p-5 max-w-sm">
      <div className="mb-3 pb-2 border-b border-gray-200">
        <p className="text-sm font-semibold text-gray-900">Day {label}</p>
      </div>
      
      {/* Average Path - Highlighted */}
      {averageData && (
        <div className="mb-3 pb-2 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div 
                className="w-3 h-3 rounded-full" 
                style={{ backgroundColor: averageData.color }}
              />
              <span className="text-sm font-semibold text-gray-900">Average</span>
            </div>
            <span className="text-sm font-semibold text-gray-900">
              ${averageData.value.toFixed(2)}
            </span>
          </div>
        </div>
      )}

      {/* Statistics Summary */}
      <div className="mb-3 pb-2 border-b border-gray-200 grid grid-cols-3 gap-2 text-xs">
        <div>
          <p className="text-gray-500">Min</p>
          <p className="font-semibold text-gray-900">${min.toFixed(2)}</p>
        </div>
        <div>
          <p className="text-gray-500">Avg</p>
          <p className="font-semibold text-gray-900">${avg.toFixed(2)}</p>
        </div>
        <div>
          <p className="text-gray-500">Max</p>
          <p className="font-semibold text-gray-900">${max.toFixed(2)}</p>
        </div>
      </div>

      {/* Individual Paths - Scrollable */}
      <div className="max-h-48 overflow-y-auto">
        <p className="text-xs text-gray-500 mb-2 font-medium">Individual Paths ({pathData.length})</p>
        <div className="space-y-1">
          {pathData.slice(0, 20).map((item, index) => {
            const pathIndex = parseInt(item.dataKey.replace('path', ''));
            return (
              <div key={index} className="flex items-center justify-between text-xs py-0.5">
                <div className="flex items-center gap-2 min-w-0">
                  <div 
                    className="w-2.5 h-2.5 rounded-full flex-shrink-0" 
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-gray-600 truncate">
                    {item.name || `Path ${pathIndex + 1}`}
                  </span>
                </div>
                <span className="text-gray-900 font-medium ml-2">
                  ${item.value.toFixed(2)}
                </span>
              </div>
            );
          })}
          {pathData.length > 20 && (
            <p className="text-xs text-gray-400 mt-2 pt-2 border-t border-gray-100">
              +{pathData.length - 20} more paths
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

// Extended color palette for more unique colors
const generateColorPalette = (numColors) => {
  const baseColors = [
    '#8B5CF6', '#F59E0B', '#10B981', '#FBBF24', '#EC4899',
    '#84CC16', '#A855F7', '#06B6D4', '#EAB308', '#3B82F6',
    '#EF4444', '#14B8A6', '#F97316', '#6366F1', '#8B5CF6',
    '#EC4899', '#06B6D4', '#84CC16', '#F59E0B', '#10B981'
  ];
  
  if (numColors <= baseColors.length) {
    return baseColors.slice(0, numColors);
  }
  
  // Generate additional colors by varying hue
  const colors = [...baseColors];
  for (let i = baseColors.length; i < numColors; i++) {
    const hue = (i * 137.508) % 360; // Golden angle approximation for color distribution
    const saturation = 60 + (i % 3) * 10; // Vary saturation
    const lightness = 50 + (i % 2) * 10; // Vary lightness
    colors.push(`hsl(${hue}, ${saturation}%, ${lightness}%)`);
  }
  
  return colors;
};

const SimulationChart = ({ paths, initialPrice, tradingDays, height = 500 }) => {
  // Zoom state
  const [xZoom, setXZoom] = useState({ start: 0, end: null }); // null means full range
  const [yZoom, setYZoom] = useState({ min: null, max: null }); // null means auto
  const [isDragging, setIsDragging] = useState(false);
  const chartContainerRef = useRef(null);
  const dragStartRef = useRef({ x: 0, y: 0, xStart: 0, xEnd: 0, yMin: 0, yMax: 0 });

  // Show all paths, but limit to reasonable number for performance (up to 100)
  const maxPathsToShow = Math.min(paths.length, 100);
  const pathsToShow = paths.slice(0, maxPathsToShow);
  
  // Generate unique colors for all paths
  const pathColors = useMemo(() => generateColorPalette(pathsToShow.length), [pathsToShow.length]);
  
  // Transform paths into chart data format
  const chartData = useMemo(() => {
    const data = [];
    for (let day = 0; day <= tradingDays; day++) {
      const dataPoint = { day };
      pathsToShow.forEach((path, index) => {
        dataPoint[`path${index}`] = path[day];
      });
      data.push(dataPoint);
    }
    return data;
  }, [pathsToShow, tradingDays]);
  
  // Calculate average path
  const averagePath = useMemo(() => {
    const avg = [];
    for (let day = 0; day <= tradingDays; day++) {
      const sum = paths.reduce((acc, path) => acc + path[day], 0);
      avg.push({ day, average: sum / paths.length });
    }
    return avg;
  }, [paths, tradingDays]);

  // Calculate base Y-axis domain (full range)
  const baseYDomain = useMemo(() => {
    let maxValue = 0;
    
    pathsToShow.forEach(path => {
      const pathMax = Math.max(...path);
      if (pathMax > maxValue) {
        maxValue = pathMax;
      }
    });
    
    averagePath.forEach(point => {
      if (point.average > maxValue) maxValue = point.average;
    });
    
    const paddedMax = maxValue * 1.03;
    return [0, paddedMax];
  }, [pathsToShow, averagePath]);

  // Calculate Y-axis domain with zoom
  const yAxisDomain = useMemo(() => {
    if (yZoom.min !== null && yZoom.max !== null) {
      return [yZoom.min, yZoom.max];
    }
    return baseYDomain;
  }, [yZoom, baseYDomain]);

  // Calculate X-axis domain with zoom
  const xAxisDomain = useMemo(() => {
    if (xZoom.end !== null) {
      return [xZoom.start, xZoom.end];
    }
    return [0, tradingDays];
  }, [xZoom, tradingDays]);

  // Handle wheel event for zooming
  const handleWheel = useCallback((e) => {
    // Prevent page scrolling when zooming the chart
    e.preventDefault();
    e.stopPropagation();
    
    const delta = e.deltaY;
    // Zoom in when scrolling up (negative delta), zoom out when scrolling down (positive delta)
    const zoomFactor = delta > 0 ? 1.1 : 0.9;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // Calculate relative position in chart area (accounting for margins)
    const chartWidth = rect.width - 110; // Subtract left and right margins
    const chartHeight = rect.height - 100; // Subtract top and bottom margins
    const relativeX = Math.max(0, Math.min(1, (x - 70) / chartWidth)); // Left margin is ~70px, clamp to [0,1]
    const relativeY = Math.max(0, Math.min(1, (y - 50) / chartHeight)); // Top margin is ~50px, clamp to [0,1]
    
    // Zoom X-axis
    const currentXStart = xZoom.start;
    const currentXEnd = xZoom.end !== null ? xZoom.end : tradingDays;
    const xRange = currentXEnd - currentXStart;
    const xCenter = currentXStart + xRange * relativeX;
    const newXRange = xRange * zoomFactor;
    const newXStart = Math.max(0, xCenter - newXRange * relativeX);
    const newXEnd = Math.min(tradingDays, newXStart + newXRange);
    
    // Zoom Y-axis
    const currentYMin = yZoom.min !== null ? yZoom.min : baseYDomain[0];
    const currentYMax = yZoom.max !== null ? yZoom.max : baseYDomain[1];
    const yRange = currentYMax - currentYMin;
    const yCenter = currentYMin + yRange * (1 - relativeY); // Invert Y coordinate
    const newYRange = yRange * zoomFactor;
    const newYMin = Math.max(0, yCenter - newYRange * (1 - relativeY));
    const newYMax = Math.min(baseYDomain[1], newYMin + newYRange);
    
    // Apply limits to prevent over-zooming or under-zooming
    if (newXRange < 5 || newXRange > tradingDays) return; // Min 5 days, max full range
    if (newYRange < baseYDomain[1] * 0.01 || newYRange > baseYDomain[1]) return; // Min 1% of range, max full range
    
    // Allow zoom to go beyond boundaries - lines will be clipped by axis domain
    // No need to constrain here, the axis domain will handle clipping
    
    setXZoom({ start: newXStart, end: newXEnd });
    setYZoom({ min: newYMin, max: newYMax });
  }, [xZoom, yZoom, tradingDays, baseYDomain]);
  
  // Use native event listener to prevent page scroll more reliably
  React.useEffect(() => {
    const container = chartContainerRef.current;
    if (!container) return;
    
    const handleWheelNative = (e) => {
      e.preventDefault();
      e.stopPropagation();
      
      const delta = e.deltaY;
      const zoomFactor = delta > 0 ? 1.1 : 0.9;
      const rect = container.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      const chartWidth = rect.width - 110;
      const chartHeight = rect.height - 100;
      const relativeX = Math.max(0, Math.min(1, (x - 70) / chartWidth));
      const relativeY = Math.max(0, Math.min(1, (y - 50) / chartHeight));
      
      const currentXStart = xZoom.start;
      const currentXEnd = xZoom.end !== null ? xZoom.end : tradingDays;
      const xRange = currentXEnd - currentXStart;
      const xCenter = currentXStart + xRange * relativeX;
      const newXRange = xRange * zoomFactor;
      const newXStart = Math.max(0, xCenter - newXRange * relativeX);
      const newXEnd = Math.min(tradingDays, newXStart + newXRange);
      
      const currentYMin = yZoom.min !== null ? yZoom.min : baseYDomain[0];
      const currentYMax = yZoom.max !== null ? yZoom.max : baseYDomain[1];
      const yRange = currentYMax - currentYMin;
      const yCenter = currentYMin + yRange * (1 - relativeY);
      const newYRange = yRange * zoomFactor;
      const newYMin = Math.max(0, yCenter - newYRange * (1 - relativeY));
      const newYMax = Math.min(baseYDomain[1], newYMin + newYRange);
      
      if (newXRange < 5 || newXRange > tradingDays) return;
      if (newYRange < baseYDomain[1] * 0.01 || newYRange > baseYDomain[1]) return;
      
      setXZoom({ start: newXStart, end: newXEnd });
      setYZoom({ min: newYMin, max: newYMax });
    };
    
    container.addEventListener('wheel', handleWheelNative, { passive: false });
    
    return () => {
      container.removeEventListener('wheel', handleWheelNative);
    };
  }, [xZoom, yZoom, tradingDays, baseYDomain]);

  // Handle mouse down for dragging
  const handleMouseDown = useCallback((e) => {
    if (e.button !== 0) return; // Only handle left mouse button
    
    const isZoomed = xZoom.end !== null || yZoom.min !== null;
    if (!isZoomed) return; // Only allow dragging when zoomed
    
    setIsDragging(true);
    const currentXStart = xZoom.start;
    const currentXEnd = xZoom.end !== null ? xZoom.end : tradingDays;
    const currentYMin = yZoom.min !== null ? yZoom.min : baseYDomain[0];
    const currentYMax = yZoom.max !== null ? yZoom.max : baseYDomain[1];
    
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      xStart: currentXStart,
      xEnd: currentXEnd,
      yMin: currentYMin,
      yMax: currentYMax,
    };
    
    e.preventDefault();
    e.stopPropagation();
  }, [xZoom, yZoom, tradingDays, baseYDomain]);

  // Handle mouse move for dragging
  const handleMouseMove = useCallback((e) => {
    if (!isDragging) return;
    
    const rect = chartContainerRef.current?.getBoundingClientRect();
    if (!rect) return;
    
    const chartWidth = rect.width - 110; // Account for margins
    const chartHeight = rect.height - 100; // Account for margins
    
    const deltaX = e.clientX - dragStartRef.current.x;
    const deltaY = e.clientY - dragStartRef.current.y;
    
    // Convert pixel movement to data space - scale by current zoom range
    const xRange = dragStartRef.current.xEnd - dragStartRef.current.xStart;
    const yRange = dragStartRef.current.yMax - dragStartRef.current.yMin;
    
    // Scale movement based on current zoom level (drag right = pan left, drag down = pan up)
    const xDelta = (deltaX / chartWidth) * xRange;
    const yDelta = (deltaY / chartHeight) * yRange;
    
    // Calculate new positions (drag right/down moves view left/up)
    let newXStart = dragStartRef.current.xStart - xDelta;
    let newXEnd = dragStartRef.current.xEnd - xDelta;
    
    // Allow panning beyond boundaries - lines will be clipped by the axis domain
    // Only prevent panning if it would go completely out of bounds
    if (newXEnd - newXStart > tradingDays) {
      // If zoom range is larger than full range, keep it centered
      newXStart = 0;
      newXEnd = tradingDays;
    } else {
      // Allow panning beyond boundaries - chart will clip
      if (newXStart < 0 && newXEnd <= tradingDays) {
        // Allow negative start, but keep end within bounds
        newXEnd = Math.min(tradingDays, newXEnd);
      }
      if (newXEnd > tradingDays && newXStart >= 0) {
        // Allow end beyond bounds, but keep start within bounds
        newXStart = Math.max(0, newXStart);
      }
    }
    
    // Calculate new Y positions (invert Y drag direction - drag down moves view down)
    let newYMin = dragStartRef.current.yMin + yDelta;
    let newYMax = dragStartRef.current.yMax + yDelta;
    
    // Allow panning beyond boundaries - lines will be clipped by the axis domain
    if (newYMax - newYMin > baseYDomain[1] - baseYDomain[0]) {
      // If zoom range is larger than full range, keep it at full range
      newYMin = baseYDomain[0];
      newYMax = baseYDomain[1];
    }
    // Otherwise allow panning beyond boundaries - chart will clip the lines
    
    setXZoom({ start: newXStart, end: newXEnd });
    setYZoom({ min: newYMin, max: newYMax });
  }, [isDragging, tradingDays, baseYDomain]);

  // Handle mouse up to stop dragging
  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  // Add global mouse event listeners for dragging
  React.useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);

  // Reset zoom
  const resetZoom = useCallback((e) => {
    e?.stopPropagation();
    setXZoom({ start: 0, end: null });
    setYZoom({ min: null, max: null });
  }, []);

  // Don't filter data - let the axis domain clip the lines
  // This allows lines to be cut off at boundaries when zoomed
  const filteredChartData = chartData;
  const filteredAveragePath = averagePath;

  const isZoomed = xZoom.end !== null || yZoom.min !== null;

  return (
    <div className="w-full relative">
      {isZoomed && (
        <button
          onClick={resetZoom}
          className="absolute top-2 right-2 z-10 px-3 py-1.5 bg-interactive-buttonPrimary text-interactive-buttonText rounded-button text-sm font-semibold hover:opacity-90 transition-opacity focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-interactive-buttonPrimary"
          title="Reset zoom"
        >
          Reset Zoom
        </button>
      )}
      <div 
        ref={chartContainerRef}
        onMouseDown={handleMouseDown}
        style={{ cursor: isZoomed ? (isDragging ? 'grabbing' : 'grab') : 'crosshair', touchAction: 'none' }}
      >
        <ResponsiveContainer width="100%" height={height}>
          <LineChart 
            data={filteredChartData} 
            margin={{ top: 50, right: 40, left: 70, bottom: 50 }}
          >
          <CartesianGrid 
            strokeDasharray="3 3" 
            stroke="#E5E7EB" 
            strokeOpacity={0.6}
            vertical={false}
          />
          <XAxis 
            dataKey="day" 
            domain={xAxisDomain}
            type="number"
            scale="linear"
            allowDataOverflow={false}
            stroke="#6B7280"
            strokeWidth={1}
            tick={{ fill: '#6B7280', fontSize: 12, fontWeight: 400 }}
            tickLine={{ stroke: '#6B7280', strokeWidth: 1 }}
            axisLine={{ stroke: '#6B7280', strokeWidth: 1 }}
            label={{ 
              value: 'Trading Days', 
              position: 'insideBottom', 
              offset: -10, 
              style: { fill: '#4B5563', fontSize: 13, fontWeight: 500 } 
            }}
            tickFormatter={(value) => Math.round(value)}
            interval="preserveStartEnd"
          />
          <YAxis 
            domain={yAxisDomain}
            allowDataOverflow={true}
            stroke="#6B7280"
            strokeWidth={1}
            tick={{ fill: '#6B7280', fontSize: 12, fontWeight: 400 }}
            tickLine={{ stroke: '#6B7280', strokeWidth: 1 }}
            axisLine={{ stroke: '#6B7280', strokeWidth: 1 }}
            label={{ 
              value: 'Price ($)', 
              angle: -90, 
              position: 'insideLeft', 
              offset: -15,
              style: { fill: '#4B5563', fontSize: 13, fontWeight: 500 } 
            }}
            tickFormatter={(value) => `$${value.toLocaleString()}`}
            width={60}
          />
          <RechartsTooltip 
            content={<CustomTooltip pathColors={pathColors} />}
            cursor={{ stroke: '#6B7280', strokeWidth: 1, strokeDasharray: '5 5', opacity: 0.3 }}
          />
          {pathsToShow.map((path, index) => (
            <Line
              key={index}
              type="linear"
              dataKey={`path${index}`}
              stroke={pathColors[index]}
              strokeWidth={1.5}
              strokeOpacity={0.6}
              dot={false}
              activeDot={{ r: 4, fill: pathColors[index], strokeWidth: 2, stroke: '#fff' }}
              name={pathsToShow.length <= 20 ? `Sim ${index + 1}` : undefined}
              isAnimationActive={false}
            />
          ))}
          <Line
            type="linear"
            data={filteredAveragePath}
            dataKey="average"
            stroke="#EF4444"
            strokeWidth={3}
            strokeOpacity={1}
            dot={false}
            activeDot={{ r: 5, fill: '#EF4444', strokeWidth: 2, stroke: '#fff' }}
            name="Average"
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
      </div>
      {paths.length > maxPathsToShow && (
        <p className="text-sm text-text-secondary mt-3 text-center">
          Showing {maxPathsToShow} of {paths.length} simulation paths for performance
        </p>
      )}
    </div>
  );
};

export default SimulationChart;

