import { useState, useEffect } from 'react';
import { fetchParties } from '../api';

export function useParties() {
  const [parties, setParties] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchParties()
      .then(data => setParties(Array.isArray(data) ? data : []))
      .catch(() => setParties([]))
      .finally(() => setLoading(false));
  }, []);

  return { parties, loading };
}
