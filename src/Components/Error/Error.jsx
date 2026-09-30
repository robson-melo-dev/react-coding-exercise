import React from 'react';

/**
 * Failure messages by kind. The rate-limit case is the one users actually meet:
 * Launch Library 2 allows roughly 15 anonymous requests per hour per IP, so a
 * reviewer opening the demo twice in an hour will see it, and the raw upstream
 * text ("Request was throttled. Expected available in 3266 seconds.") reads
 * like a bug rather than a quota.
 */
const MESSAGES = {
  'rate-limited':
    "You've hit the launch API's rate limit. It allows about 15 requests per hour, so please wait a few minutes and try again.",
  'not-found': "We couldn't find that launch.",
  network: "We couldn't reach the launch API. Check your connection and try again.",
};

const FALLBACK = 'Something went wrong while loading launches.';

const Error = ({ error }) => (
  <div className="error__container d-flex justify-content-center align-items-center">
    <h3>{MESSAGES[error?.kind] || error?.message || FALLBACK}</h3>
  </div>
);

export default Error;
