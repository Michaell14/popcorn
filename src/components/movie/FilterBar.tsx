import React from 'react';
import { ScrollView, View } from 'react-native';
import { FilterChip } from './FilterChip';
import { MovieFilters } from './FiltersModal';

export type FilterType = 'genre' | 'year' | 'rating' | 'sort';

interface FilterBarProps {
  activeFilters: MovieFilters;
  onOpenFilter: (type: FilterType) => void;
}

export function FilterBar({ activeFilters, onOpenFilter }: FilterBarProps) {
  const hasGenres = activeFilters.genres.length > 0;
  const hasYearRange = !!(activeFilters.yearFrom || activeFilters.yearTo);
  const hasRating = activeFilters.minRating > 0;
  const hasSort = activeFilters.sortBy !== 'popularity.desc';

  const getGenreLabel = () => {
    if (!hasGenres) return 'Genre';
    const count = activeFilters.genres.length;
    return count === 1 ? 'Genre (1)' : `Genre (${count})`;
  };

  const getYearLabel = () => {
    if (!hasYearRange) return 'Year';
    const { yearFrom, yearTo } = activeFilters;
    if (yearFrom && yearTo) return `${yearFrom}-${yearTo}`;
    if (yearFrom) return `${yearFrom}+`;
    if (yearTo) return `-${yearTo}`;
    return 'Year';
  };

  const getRatingLabel = () => {
    if (!hasRating) return 'Rating';
    return `${activeFilters.minRating}+ Stars`;
  };

  const getSortLabel = () => {
    if (!hasSort) return 'Sort';
    const sortLabels: Record<string, string> = {
      'popularity.desc': 'Popular',
      'release_date.desc': 'Recent',
      'vote_average.desc': 'Rated',
      'title.asc': 'A-Z',
    };
    return sortLabels[activeFilters.sortBy] || 'Sort';
  };

  return (
    <View className="border-b border-white/10">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 12 }}
      >
        <FilterChip
          label={getGenreLabel()}
          isActive={hasGenres}
          onPress={() => onOpenFilter('genre')}
          testID="filter-chip-genre"
        />
        <FilterChip
          label={getYearLabel()}
          isActive={hasYearRange}
          onPress={() => onOpenFilter('year')}
          testID="filter-chip-year"
        />
        <FilterChip
          label={getRatingLabel()}
          isActive={hasRating}
          onPress={() => onOpenFilter('rating')}
          testID="filter-chip-rating"
        />
        <FilterChip
          label={getSortLabel()}
          isActive={hasSort}
          onPress={() => onOpenFilter('sort')}
          testID="filter-chip-sort"
        />
      </ScrollView>
    </View>
  );
}
