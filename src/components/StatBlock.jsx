import React from 'react';

const StatBlock = ({ label, value, variant = 'blue', formatValue = (v) => v }) => {
  const variantColors = {
    blue: 'bg-stat-blue',
    green: 'bg-stat-green',
    red: 'bg-stat-red',
    purple: 'bg-stat-purple',
  };

  return (
    <div className={`stat-block ${variantColors[variant]}`}>
      <div className="text-base text-text-secondary font-normal">{label}</div>
      <div className="text-[28px] font-bold text-text-primary">{formatValue(value)}</div>
    </div>
  );
};

export default StatBlock;

