import React, { useState, useRef, useEffect } from 'react';

const Tooltip = ({ children, content }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [position, setPosition] = useState({ 
    placement: 'top',
    left: '50%',
    transform: 'translateX(-50%)'
  });
  const tooltipRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    if (isVisible && tooltipRef.current && containerRef.current) {
      const tooltip = tooltipRef.current;
      const container = containerRef.current;
      const containerRect = container.getBoundingClientRect();
      
      // Force a reflow to get accurate tooltip dimensions
      tooltip.style.visibility = 'hidden';
      tooltip.style.display = 'block';
      const tooltipRect = tooltip.getBoundingClientRect();
      tooltip.style.visibility = 'visible';
      
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const padding = 8;
      
      let placement = 'top';
      let left = '50%';
      let transform = 'translateX(-50%)';
      let right = undefined;

      // Check if tooltip would be cut off at the top
      const spaceAbove = containerRect.top;
      const spaceBelow = viewportHeight - containerRect.bottom;
      
      if (spaceAbove < tooltipRect.height + padding && spaceBelow > spaceAbove) {
        placement = 'bottom';
      }

      // Calculate horizontal position
      const centerX = containerRect.left + (containerRect.width / 2);
      const tooltipHalfWidth = tooltipRect.width / 2;
      
      // Check if tooltip would be cut off on the left
      if (centerX - tooltipHalfWidth < padding) {
        left = '0';
        transform = 'none';
      }
      // Check if tooltip would be cut off on the right
      else if (centerX + tooltipHalfWidth > viewportWidth - padding) {
        left = 'auto';
        right = '0';
        transform = 'none';
      }

      setPosition({ placement, left, right, transform });
    }
  }, [isVisible]);

  const isBottom = position.placement === 'bottom';

  return (
    <div
      ref={containerRef}
      className="relative inline-block"
      onMouseEnter={() => setIsVisible(true)}
      onMouseLeave={() => setIsVisible(false)}
    >
      {children}
      {isVisible && (
        <div
          ref={tooltipRef}
          className={`absolute z-50 w-72 max-w-[90vw] p-3 bg-text-primary text-interactive-buttonText rounded-lg text-sm shadow-xl ${isBottom ? 'top-full mt-2' : 'bottom-full mb-2'}`}
          style={{
            left: position.left,
            right: position.right,
            transform: position.transform,
          }}
        >
          {content}
          <div 
            className={`absolute ${isBottom ? 'bottom-full -mb-1' : 'top-full -mt-1'} left-1/2 transform -translate-x-1/2`}
          >
            <div className={`border-4 border-transparent ${isBottom ? 'border-b-text-primary' : 'border-t-text-primary'}`}></div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Tooltip;

