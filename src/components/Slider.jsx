import React from 'react';
import Tooltip from './Tooltip';

const Slider = ({ 
  label, 
  value, 
  onChange, 
  min, 
  max, 
  step = 1,
  formatValue = (v) => v,
  tooltipContent,
  showValue = true,
  showInput = false
}) => {
  const [inputValue, setInputValue] = React.useState(value);

  React.useEffect(() => {
    setInputValue(value !== null && value !== undefined ? value : '');
  }, [value]);

  const handleInputChange = (e) => {
    const inputVal = e.target.value;
    if (inputVal === '') {
      // Allow empty value
      setInputValue('');
      onChange(null);
    } else {
      const newValue = Number(inputVal);
      if (!isNaN(newValue)) {
        setInputValue(inputVal);
        // Only call onChange if value is within valid range
        if (newValue >= min && newValue <= max) {
          onChange(newValue);
        }
        // If out of range, just update local state (will be corrected on blur)
      }
    }
  };

  const handleInputBlur = () => {
    // If empty or invalid, reset to min value
    if (inputValue === '' || inputValue === null || inputValue === undefined || isNaN(Number(inputValue))) {
      setInputValue(min);
      onChange(min);
    } else {
      const numValue = Number(inputValue);
      if (numValue < min) {
        setInputValue(min);
        onChange(min);
      } else if (numValue > max) {
        setInputValue(max);
        onChange(max);
      } else {
        // Valid value, ensure it matches the current value
        setInputValue(value !== null && value !== undefined ? value : min);
      }
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <Tooltip content={tooltipContent}>
          <label className="text-base text-text-secondary font-normal cursor-help">
            {label}
          </label>
        </Tooltip>
        <div className="flex items-center gap-2">
          {showInput ? (
            <input
              type="number"
              value={inputValue === null || inputValue === '' ? '' : inputValue}
              onChange={handleInputChange}
              onBlur={handleInputBlur}
              min={min}
              max={max}
              step={step}
              className="input-field w-16 text-right text-sm focus:outline-none focus:ring-2 focus:ring-interactive-buttonPrimary focus:ring-offset-2 transition-all [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [-moz-appearance:textfield]"
            />
          ) : (
            showValue && (
              <span className="text-lg font-semibold text-text-primary">
                {formatValue(value)}
              </span>
            )
          )}
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value !== null && value !== undefined ? value : min}
        onChange={(e) => onChange(Number(e.target.value))}
        className="slider"
        style={{
          background: `linear-gradient(to right, #1A1A1A 0%, #1A1A1A ${value !== null && value !== undefined ? ((value - min) / (max - min)) * 100 : 0}%, #E5E7EB ${value !== null && value !== undefined ? ((value - min) / (max - min)) * 100 : 0}%, #E5E7EB 100%)`,
        }}
      />
    </div>
  );
};

export default Slider;

