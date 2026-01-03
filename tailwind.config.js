/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: {
          primary: '#F0F4FF',
          secondary: '#FFFFFF',
          card: '#FFFFFF',
        },
        text: {
          primary: '#1A1A1A',
          secondary: '#6B7280',
          label: '#4B5563',
        },
        interactive: {
          buttonPrimary: '#1A1A1A',
          buttonText: '#FFFFFF',
          inputBackground: '#F3F4F6',
          inputBorder: '#E5E7EB',
        },
        data: {
          positive: '#10B981',
          negative: '#EF4444',
          neutral: '#3B82F6',
          average: '#EF4444',
        },
        stat: {
          blue: '#EFF6FF',
          green: '#F0FDF4',
          red: '#FEF2F2',
          purple: '#FAF5FF',
        },
      },
      fontFamily: {
        primary: ['system-ui', '-apple-system', 'sans-serif'],
      },
      fontSize: {
        pageTitle: '32px',
        sectionTitle: '24px',
        cardTitle: '20px',
        subsectionTitle: '18px',
        body: '16px',
        label: '14px',
        caption: '12px',
      },
      spacing: {
        cardPadding: '24px',
        cardGap: '24px',
        sectionGap: '16px',
        elementGap: '12px',
      },
      borderRadius: {
        card: '16px',
        statBlock: '12px',
        button: '8px',
        input: '8px',
      },
      boxShadow: {
        card: '0 1px 3px rgba(0, 0, 0, 0.1)',
      },
    },
  },
  plugins: [],
}

