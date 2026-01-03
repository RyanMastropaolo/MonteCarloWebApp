import React from 'react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

const ExportButton = ({ chartRef, statistics, ticker, parameters }) => {
  const handleExport = async () => {
    try {
      // Create a container for the export
      const exportContainer = document.createElement('div');
      exportContainer.style.position = 'absolute';
      exportContainer.style.left = '-9999px';
      exportContainer.style.width = '1200px';
      exportContainer.style.backgroundColor = '#FFFFFF';
      exportContainer.style.padding = '40px';
      document.body.appendChild(exportContainer);

      // Add title
      const title = document.createElement('h1');
      title.textContent = `Monte Carlo Simulation Report - ${ticker}`;
      title.style.fontSize = '24px';
      title.style.fontWeight = 'bold';
      title.style.marginBottom = '20px';
      title.style.color = '#1A1A1A';
      exportContainer.appendChild(title);

      // Add parameters section
      const paramsSection = document.createElement('div');
      paramsSection.style.marginBottom = '30px';
      paramsSection.innerHTML = `
        <h2 style="font-size: 18px; font-weight: 600; margin-bottom: 10px; color: #1A1A1A;">Simulation Parameters</h2>
        <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; font-size: 14px; color: #6B7280;">
          <div>Initial Price: $${parameters.initialPrice.toFixed(2)}</div>
          <div>Drift: ${(parameters.drift * 100).toFixed(2)}%</div>
          <div>Volatility: ${(parameters.volatility * 100).toFixed(2)}%</div>
          <div>Trading Days: ${parameters.tradingDays}</div>
          <div>Number of Simulations: ${parameters.numSimulations}</div>
        </div>
      `;
      exportContainer.appendChild(paramsSection);

      // Add statistics section
      const statsSection = document.createElement('div');
      statsSection.style.marginBottom = '30px';
      statsSection.innerHTML = `
        <h2 style="font-size: 18px; font-weight: 600; margin-bottom: 10px; color: #1A1A1A;">Statistical Summary</h2>
        <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; font-size: 14px;">
          <div style="color: #6B7280;">Mean Final Price: <span style="color: #1A1A1A; font-weight: 600;">$${statistics.mean.toFixed(2)}</span></div>
          <div style="color: #6B7280;">Standard Deviation: <span style="color: #1A1A1A; font-weight: 600;">$${statistics.stdDev.toFixed(2)}</span></div>
          <div style="color: #6B7280;">Minimum: <span style="color: #1A1A1A; font-weight: 600;">$${statistics.min.toFixed(2)}</span></div>
          <div style="color: #6B7280;">Maximum: <span style="color: #1A1A1A; font-weight: 600;">$${statistics.max.toFixed(2)}</span></div>
          <div style="color: #6B7280;">5th Percentile: <span style="color: #1A1A1A; font-weight: 600;">$${statistics.p5.toFixed(2)}</span></div>
          <div style="color: #6B7280;">25th Percentile: <span style="color: #1A1A1A; font-weight: 600;">$${statistics.p25.toFixed(2)}</span></div>
          <div style="color: #6B7280;">Median (50th): <span style="color: #1A1A1A; font-weight: 600;">$${statistics.p50.toFixed(2)}</span></div>
          <div style="color: #6B7280;">75th Percentile: <span style="color: #1A1A1A; font-weight: 600;">$${statistics.p75.toFixed(2)}</span></div>
          <div style="color: #6B7280;">95th Percentile: <span style="color: #1A1A1A; font-weight: 600;">$${statistics.p95.toFixed(2)}</span></div>
          <div style="color: #6B7280;">Probability of Profit: <span style="color: #1A1A1A; font-weight: 600;">${statistics.probabilityOfProfit.toFixed(2)}%</span></div>
          <div style="color: #6B7280;">Average Return: <span style="color: #1A1A1A; font-weight: 600;">${statistics.avgReturnPercent.toFixed(2)}%</span></div>
        </div>
      `;
      exportContainer.appendChild(statsSection);

      // Capture chart
      if (chartRef.current) {
        const chartCanvas = await html2canvas(chartRef.current, {
          backgroundColor: '#FFFFFF',
          scale: 2,
        });
        const chartImg = document.createElement('img');
        chartImg.src = chartCanvas.toDataURL();
        chartImg.style.width = '100%';
        chartImg.style.marginTop = '20px';
        exportContainer.appendChild(chartImg);
      }

      // Wait for image to load
      await new Promise(resolve => setTimeout(resolve, 500));

      // Capture the entire export container
      const canvas = await html2canvas(exportContainer, {
        backgroundColor: '#FFFFFF',
        scale: 2,
      });

      // Create PDF
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210;
      const pageHeight = 297;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;

      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(`monte-carlo-simulation-${ticker}-${new Date().toISOString().split('T')[0]}.pdf`);

      // Cleanup
      document.body.removeChild(exportContainer);
    } catch (error) {
      console.error('Error exporting:', error);
      alert('Failed to export. Please try again.');
    }
  };

  return (
    <button
      onClick={handleExport}
      className="btn-primary hover:opacity-90 active:scale-[0.98] transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-interactive-buttonPrimary"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        className="h-5 w-5"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
        />
      </svg>
      Export Report
    </button>
  );
};

export default ExportButton;

