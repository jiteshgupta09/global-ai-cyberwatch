import {useCallback, useEffect, useState} from 'react';
import type {
  CountriesDataset,
  CyberWatchBundle,
  IncidentsDataset,
  IndustriesDataset,
  MetadataDataset,
  SourcesDataset,
} from '../types/intelligence';

const REFRESH_INTERVAL_MS = 5 * 60 * 1000; // Auto-refresh every 5 minutes without full page reload

async function fetchJsonNoCache<T>(path: string, bust: number): Promise<T> {
  const response = await fetch(`${path}?t=${bust}`, {
    cache: 'no-store',
    headers: {
      'Cache-Control': 'no-cache',
      Pragma: 'no-cache',
    },
  });
  if (!response.ok) {
    throw new Error(`Failed to load ${path} (HTTP ${response.status})`);
  }
  return (await response.json()) as T;
}

export function useCyberWatchData() {
  const [data, setData] = useState<CyberWatchBundle | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const bust = Date.now();
      const [incidents, sources, countries, industries, metadata] = await Promise.all([
        fetchJsonNoCache<IncidentsDataset>('/data/incidents.json', bust),
        fetchJsonNoCache<SourcesDataset>('/data/sources.json', bust),
        fetchJsonNoCache<CountriesDataset>('/data/countries.json', bust),
        fetchJsonNoCache<IndustriesDataset>('/data/industries.json', bust),
        fetchJsonNoCache<MetadataDataset>('/data/metadata.json', bust),
      ]);

      setData({
        incidents,
        sources,
        countries,
        industries,
        metadata,
        fetchedAt: new Date(),
      });
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load threat intelligence dataset.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAll(false);
    const id = window.setInterval(() => {
      loadAll(false);
    }, REFRESH_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [loadAll]);

  return {
    data,
    loading,
    refreshing,
    error,
    refresh: () => loadAll(true),
  };
}
