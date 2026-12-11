import { RotateCcw, Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { SearchEventsParams } from '../types';

const CATEGORIES = ['All', 'Concert', 'Conference', 'Sports', 'Theatre'] as const;

interface EventSearchFilterProps {
  onSearch: (params: SearchEventsParams) => void;
  onReset: () => void;
  isLoading?: boolean;
}

export function EventSearchFilter({
  onSearch,
  onReset,
  isLoading = false,
}: EventSearchFilterProps) {
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const buildParams = (nextCategory = category): SearchEventsParams => ({
    name: name.trim() || undefined,
    venue: venue.trim() || undefined,
    category: nextCategory !== 'All' ? nextCategory : undefined,
    startDate: startDate ? `${startDate}T00:00:00.000Z` : undefined,
    endDate: endDate ? `${endDate}T23:59:59.999Z` : undefined,
    minPrice: minPrice !== '' ? Number(minPrice) : undefined,
    maxPrice: maxPrice !== '' ? Number(maxPrice) : undefined,
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearch(buildParams());
  };

  const handleCategoryPillClick = (nextCategory: string) => {
    setCategory(nextCategory);
    onSearch(buildParams(nextCategory));
  };

  const handleReset = () => {
    setName('');
    setVenue('');
    setCategory('All');
    setStartDate('');
    setEndDate('');
    setMinPrice('');
    setMaxPrice('');
    onReset();
  };

  const inputClass =
    'w-full rounded-xl border border-[#E2E0DB] bg-[#FAF7F0] px-3 py-2 text-sm text-[#111111] placeholder:text-[#858585] focus:border-[#C8A96B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C8A96B]/25 dark:border-[#2E2E2E] dark:bg-[#252525] dark:text-[#F7F6F2] dark:placeholder:text-[#858585] dark:focus:bg-[#252525]';

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-[#E2E0DB] bg-white p-5 shadow-xs transition-colors dark:border-[#2E2E2E] dark:bg-[#1A1A1A]"
      aria-label="Search and filter events"
    >
      {/* Quick Category Pills */}
      <div className="mb-4 flex flex-wrap items-center gap-2 border-b border-[#E2E0DB] pb-4 dark:border-[#2E2E2E]">
        <span className="mr-1 text-xs font-semibold tracking-wider text-[#858585] uppercase">
          Explore:
        </span>
        {CATEGORIES.map((option) => {
          const active = category === option;
          return (
            <button
              key={option}
              type="button"
              disabled={isLoading}
              onClick={() => handleCategoryPillClick(option)}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-all ${
                active
                  ? 'bg-[#111111] text-[#C8A96B] shadow-xs dark:bg-[#C8A96B] dark:text-[#111111]'
                  : 'border border-[#E2E0DB] bg-[#FAF7F0] text-[#555555] hover:border-[#C8A96B] hover:text-[#111111] dark:border-[#2E2E2E] dark:bg-[#252525] dark:text-[#A8A59E] dark:hover:text-[#F7F6F2]'
              }`}
            >
              {option}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            htmlFor="filter-name"
            className="mb-1 block text-xs font-semibold tracking-wide text-[#555555] uppercase dark:text-[#A8A59E]"
          >
            Event name
          </label>
          <input
            id="filter-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Search by title..."
            className={inputClass}
          />
        </div>

        <div>
          <label
            htmlFor="filter-venue"
            className="mb-1 block text-xs font-semibold tracking-wide text-[#555555] uppercase dark:text-[#A8A59E]"
          >
            Venue
          </label>
          <input
            id="filter-venue"
            type="text"
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            placeholder="City or arena..."
            className={inputClass}
          />
        </div>

        <div>
          <label
            htmlFor="filter-category"
            className="mb-1 block text-xs font-semibold tracking-wide text-[#555555] uppercase dark:text-[#A8A59E]"
          >
            Category
          </label>
          <select
            id="filter-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={inputClass}
          >
            {CATEGORIES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label
              htmlFor="filter-min-price"
              className="mb-1 block text-xs font-semibold tracking-wide text-[#555555] uppercase dark:text-[#A8A59E]"
            >
              Min ₹
            </label>
            <input
              id="filter-min-price"
              type="number"
              min={0}
              step="0.01"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="Min ₹"
              className={inputClass}
            />
          </div>
          <div>
            <label
              htmlFor="filter-max-price"
              className="mb-1 block text-xs font-semibold tracking-wide text-[#555555] uppercase dark:text-[#A8A59E]"
            >
              Max ₹
            </label>
            <input
              id="filter-max-price"
              type="number"
              min={0}
              step="0.01"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Max ₹"
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="filter-start-date"
            className="mb-1 block text-xs font-semibold tracking-wide text-[#555555] uppercase dark:text-[#A8A59E]"
          >
            Start date
          </label>
          <input
            id="filter-start-date"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label
            htmlFor="filter-end-date"
            className="mb-1 block text-xs font-semibold tracking-wide text-[#555555] uppercase dark:text-[#A8A59E]"
          >
            End date
          </label>
          <input
            id="filter-end-date"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="flex items-end gap-2 sm:col-span-2">
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#111111] px-4 py-2 text-sm font-semibold text-[#F7F6F2] shadow-xs transition-colors hover:bg-[#C8A96B] hover:text-[#111111] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#C8A96B] dark:text-[#111111] dark:hover:bg-[#B89758]"
          >
            <Search className="h-4 w-4" />
            <span>Search</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E2E0DB] bg-white px-4 py-2 text-sm font-medium text-[#111111] transition-colors hover:border-[#C8A96B] hover:bg-[#FAF7F0] disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#2E2E2E] dark:bg-[#252525] dark:text-[#F7F6F2] dark:hover:border-[#C8A96B]"
          >
            <RotateCcw className="h-4 w-4 text-[#C8A96B]" />
            <span>Reset Filters</span>
          </button>
        </div>
      </div>
    </form>
  );
}
