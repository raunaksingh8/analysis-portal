import React from 'react';

/**
 * Clean vector zigzag trend arrows for positive growth, negative decline, and neutral stability.
 * Crisp at any zoom level and preserved cleanly in exported PDFs.
 */
export function TrendArrow({ direction = 'neutral', size = 16, className = '' }) {
  if (direction === 'positive') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 20 20"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`inline-block shrink-0 ${className}`}
        aria-label="Positive trend"
      >
        <path
          d="M2.5 14.5L7.2 9.8L10.3 12.6L16.5 5.8"
          stroke="#21835B"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12.2 5.4H17.1V10.3"
          stroke="#21835B"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (direction === 'negative') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 20 20"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`inline-block shrink-0 ${className}`}
        aria-label="Negative trend"
      >
        <path
          d="M2.5 5.5L7.2 10.2L10.3 7.4L16.5 14.2"
          stroke="#C44E52"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12.2 14.6H17.1V9.7"
          stroke="#C44E52"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (direction === 'incomplete') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 20 20"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`inline-block shrink-0 ${className}`}
        aria-label="Incomplete data"
      >
        <circle cx="10" cy="10" r="3" fill="#94A3B8" />
      </svg>
    );
  }

  // Neutral / Stable horizontal indicator
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`inline-block shrink-0 ${className}`}
      aria-label="No change"
    >
      <path
        d="M3 10H16"
        stroke="#647482"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M13 7L16.5 10L13 13"
        stroke="#647482"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
