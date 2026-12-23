import { useCallback, useEffect, useState } from 'react';

const getRoute = () => {
  const hash = window.location.hash.replace('#', '');
  return hash || '/';
};

export const useHashRoute = () => {
  const [route, setRoute] = useState(getRoute);

  useEffect(() => {
    const handleHashChange = () => {
      setRoute(getRoute());
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigate = useCallback((path) => {
    window.location.hash = path;
  }, []);

  return { route, navigate };
};
