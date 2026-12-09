import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { PaginatedResponse } from '../types';
import { logger } from '../utils/logger';
import {
  FilterBarProps,
  FilterDef,
  requiredFiltersSatisfied,
  toQueryParams,
} from '../components/ui/filters/types';

export interface FetchParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  [key: string]: unknown;
}

export interface UseEntityListOptions<T> {
  fetchFn: (params: FetchParams) => Promise<PaginatedResponse<T>>;
  initialLimit?: number;
  autoFetch?: boolean;
  defaultFilters?: Record<string, unknown>;
  searchFields?: (keyof T)[];
  /** Default true. false: no request is made, data/total reset to empty, loading stays false. */
  enabled?: boolean;
  /** Rendered by `filterBarProps`; a `required` def gates fetching until it has a value. */
  filterDefs?: FilterDef[];
}

export interface PaginationState {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
}

export interface UseEntityListReturn<T> {
  data: T[];
  filteredData: T[];
  loading: boolean;
  error: string | null;
  pagination: PaginationState;
  paginationProps: PaginationProps;
  search: string;
  sortBy: string | null;
  sortOrder: 'asc' | 'desc';
  filters: Record<string, unknown>;
  /** `enabled` (default true) AND every `required` filterDef has a value. */
  filtersReady: boolean;
  /** Search has text or any filter holds a value (not undefined/null/''/[]): an empty result is a miss, not an empty list. */
  hasActiveQuery: boolean;
  filterBarProps: FilterBarProps;

  fetch: (params?: FetchParams) => Promise<void>;
  refresh: () => Promise<void>;
  setPage: (page: number) => void;
  setLimit: (limit: number) => void;
  setSearch: (search: string) => void;
  setSort: (sortBy: string | null, sortOrder?: 'asc' | 'desc') => void;
  setFilters: (filters: Record<string, unknown>) => void;
  setFilter: (key: string, value: unknown) => void;
  clearFilters: () => void;
}

export function useEntityList<T extends object>(
  options: UseEntityListOptions<T>
): UseEntityListReturn<T> {
  const {
    fetchFn,
    initialLimit = 20,
    autoFetch = true,
    defaultFilters = {},
    searchFields = [],
    enabled = true,
    filterDefs = [],
  } = options;

  const [data, setData] = useState<T[]>([]);
  // The server search term `data` was fetched with; stored together with the
  // rows so the pair can never disagree, whichever response lands last.
  const [dataSearch, setDataSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [page, setPageState] = useState(1);
  const [limit, setLimitState] = useState(initialLimit);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [search, setSearchState] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sortBy, setSortBy] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [filters, setFiltersState] = useState<Record<string, unknown>>(defaultFilters);

  // Debounce search for server-side fetching (300ms)
  useEffect(() => {
    const handle = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(handle);
  }, [search]);

  const filtersReady = useMemo(
    () => requiredFiltersSatisfied(filterDefs, filters),
    [filterDefs, filters]
  );
  const effectiveEnabled = enabled && filtersReady;

  const hasActiveQuery =
    search.trim() !== '' ||
    Object.values(filters).some(
      (v) => !(v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0))
    );

  // A required filter going from set to unset (cleared, or a company switch
  // that wipes it) makes the previously typed search meaningless — it would
  // silently apply to whatever gets picked next.
  const wasReadyRef = useRef(filtersReady);
  useEffect(() => {
    if (wasReadyRef.current && !filtersReady) {
      setSearchState('');
    }
    wasReadyRef.current = filtersReady;
  }, [filtersReady]);

  const setPage = useCallback((next: number) => {
    setPageState(next);
  }, []);

  const setLimit = useCallback((next: number) => {
    setLimitState(next);
    setPageState(1);
  }, []);

  const setSearch = useCallback((next: string) => {
    setSearchState(next);
    setPageState(1);
  }, []);

  const setSort = useCallback(
    (newSortBy: string | null, newSortOrder: 'asc' | 'desc' = 'asc') => {
      setSortBy(newSortBy);
      setSortOrder(newSortOrder);
      setPageState(1);
    },
    []
  );

  const setFilters = useCallback((next: Record<string, unknown>) => {
    setFiltersState(next);
    setPageState(1);
  }, []);

  const setFilter = useCallback((key: string, value: unknown) => {
    setFiltersState((prev) => ({ ...prev, [key]: value }));
    setPageState(1);
  }, []);

  // Every fetch takes a ticket; a response whose ticket is no longer current is
  // dropped. Going disabled also takes a ticket, so a request still in flight
  // when a required filter is cleared cannot repopulate the emptied list.
  const requestSeqRef = useRef(0);

  const fetch = useCallback(
    async (customParams?: FetchParams) => {
      if (!effectiveEnabled) {
        requestSeqRef.current += 1;
        setData([]);
        setTotal(0);
        setTotalPages(0);
        setLoading(false);
        setError(null);
        return;
      }

      const seq = (requestSeqRef.current += 1);
      const isCurrent = () => seq === requestSeqRef.current;

      setLoading(true);
      setError(null);

      try {
        const params: FetchParams = {
          page,
          limit,
          ...toQueryParams(filters),
          ...defaultFilters,
          ...customParams,
        };

        if (debouncedSearch) params.search = debouncedSearch;
        if (sortBy) params.sortBy = sortBy;
        if (sortBy) params.sortOrder = sortOrder;

        const response = await fetchFn(params);
        if (!isCurrent()) return;

        setData(response.data || []);
        setDataSearch(debouncedSearch);
        setTotal(response.total || 0);
        setTotalPages(response.totalPages || 0);

        // Update page from response if different (e.g., server corrected invalid page)
        if (response.page && response.page !== page) {
          setPageState(response.page);
        }
      } catch (err: unknown) {
        if (!isCurrent()) return;
        logger.error('Fetch error:', err);

        let errorMessage = 'Failed to fetch data';
        if (err && typeof err === 'object') {
          const axiosError = err as {
            response?: { data?: { message?: string } };
            message?: string;
          };
          errorMessage =
            axiosError.response?.data?.message ||
            axiosError.message ||
            errorMessage;
        }

        setError(errorMessage);
        setData([]);
      } finally {
        if (isCurrent()) setLoading(false);
      }
    },
    [fetchFn, page, limit, debouncedSearch, sortBy, sortOrder, filters, defaultFilters, effectiveEnabled]
  );

  const refresh = useCallback(() => fetch(), [fetch]);

  const clearFilters = useCallback(() => {
    setSearchState('');
    setSortBy(null);
    setSortOrder('asc');
    setFiltersState(defaultFilters);
    setPageState(1);
  }, [defaultFilters]);

  /**
   * Client-side filtered data
   * Only applies if searchFields are provided, and only while `data` was
   * fetched for a different term than the one typed: it hides stale rows during
   * the debounce and request. Once the response for the current term arrives the
   * server's answer is shown untouched, so a row the server matched on a field
   * missing from `searchFields` is never dropped.
   */
  const filteredData = useMemo(() => {
    const term = search.toLowerCase().trim();
    if (!term || searchFields.length === 0 || dataSearch.trim().toLowerCase() === term) {
      return data;
    }

    return data.filter((item) =>
      searchFields.some((field) => {
        const value = (item as Record<string, unknown>)[field as string];
        if (value == null) return false;
        return String(value).toLowerCase().includes(term);
      })
    );
  }, [data, dataSearch, search, searchFields]);

  useEffect(() => {
    if (autoFetch) {
      fetch();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, limit, sortBy, sortOrder, JSON.stringify(filters), debouncedSearch, effectiveEnabled]);

  const handleFilterBarChange = useCallback(
    (key: string, value: unknown) => {
      if (key === 'search') {
        setSearch(typeof value === 'string' ? value : String(value ?? ''));
      } else {
        setFilter(key, value);
      }
    },
    [setSearch, setFilter]
  );

  const filterBarProps: FilterBarProps = useMemo(
    () => ({
      defs: filterDefs,
      values: { search, ...filters },
      onChange: handleFilterBarChange,
    }),
    [filterDefs, search, filters, handleFilterBarChange]
  );

  return {
    data,
    filteredData,
    loading,
    error,
    pagination: { page, limit, total, totalPages },
    paginationProps: {
      page,
      totalPages,
      total,
      limit,
      onPageChange: setPage,
      onLimitChange: setLimit,
    },
    search,
    sortBy,
    sortOrder,
    filters,
    filtersReady,
    hasActiveQuery,
    filterBarProps,
    fetch,
    refresh,
    setPage,
    setLimit,
    setSearch,
    setSort,
    setFilters,
    setFilter,
    clearFilters,
  };
}

export default useEntityList;
