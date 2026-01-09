import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FilterType } from './FilterBar';
import { MovieFilters } from './FiltersModal';

// TMDB Genres (most common ones)
const GENRES = [
  { id: 28, name: 'Action' },
  { id: 12, name: 'Adventure' },
  { id: 16, name: 'Animation' },
  { id: 35, name: 'Comedy' },
  { id: 80, name: 'Crime' },
  { id: 99, name: 'Documentary' },
  { id: 18, name: 'Drama' },
  { id: 10751, name: 'Family' },
  { id: 14, name: 'Fantasy' },
  { id: 36, name: 'History' },
  { id: 27, name: 'Horror' },
  { id: 10402, name: 'Music' },
  { id: 9648, name: 'Mystery' },
  { id: 10749, name: 'Romance' },
  { id: 878, name: 'Sci-Fi' },
  { id: 53, name: 'Thriller' },
  { id: 10752, name: 'War' },
  { id: 37, name: 'Western' },
];

const SORT_OPTIONS = [
  { value: 'popularity.desc', label: 'Popularity' },
  { value: 'release_date.desc', label: 'Release Date' },
  { value: 'vote_average.desc', label: 'Rating' },
  { value: 'title.asc', label: 'Title (A-Z)' },
];

const RATING_OPTIONS = [
  { value: 0, label: 'All' },
  { value: 5, label: '5+ Stars' },
  { value: 6, label: '6+ Stars' },
  { value: 7, label: '7+ Stars' },
  { value: 8, label: '8+ Stars' },
  { value: 9, label: '9+ Stars' },
];

interface FilterBottomSheetProps {
  isVisible: boolean;
  type: FilterType | null;
  currentFilters: MovieFilters;
  onApply: (filters: MovieFilters) => void;
  onClose: () => void;
}

export function FilterBottomSheet({
  isVisible,
  type,
  currentFilters,
  onApply,
  onClose,
}: FilterBottomSheetProps) {
  // Local state for each filter type
  const [selectedGenres, setSelectedGenres] = useState<number[]>([]);
  const [yearFrom, setYearFrom] = useState<string>('');
  const [yearTo, setYearTo] = useState<string>('');
  const [minRating, setMinRating] = useState<number>(0);
  const [sortBy, setSortBy] = useState<string>('popularity.desc');

  // Sync local state with current filters when modal opens
  useEffect(() => {
    if (isVisible && currentFilters) {
      setSelectedGenres(currentFilters.genres || []);
      setYearFrom(currentFilters.yearFrom?.toString() || '');
      setYearTo(currentFilters.yearTo?.toString() || '');
      setMinRating(currentFilters.minRating || 0);
      setSortBy(currentFilters.sortBy || 'popularity.desc');
    }
  }, [isVisible, currentFilters]);

  const toggleGenre = (genreId: number) => {
    setSelectedGenres((prev) =>
      prev.includes(genreId)
        ? prev.filter((id) => id !== genreId)
        : [...prev, genreId]
    );
  };

  const handleApply = () => {
    // Validate year inputs if on year filter
    if (type === 'year') {
      const fromYear = yearFrom ? parseInt(yearFrom) : undefined;
      const toYear = yearTo ? parseInt(yearTo) : undefined;

      if (fromYear && toYear && fromYear > toYear) {
        Alert.alert('Invalid Year Range', 'Start year must be before end year');
        return;
      }

      onApply({
        ...currentFilters,
        yearFrom: fromYear,
        yearTo: toYear,
      });
    } else if (type === 'genre') {
      onApply({
        ...currentFilters,
        genres: selectedGenres,
      });
    } else if (type === 'rating') {
      onApply({
        ...currentFilters,
        minRating,
      });
    } else if (type === 'sort') {
      onApply({
        ...currentFilters,
        sortBy,
      });
    }

    onClose();
  };

  const handleReset = () => {
    if (type === 'genre') {
      setSelectedGenres([]);
    } else if (type === 'year') {
      setYearFrom('');
      setYearTo('');
    } else if (type === 'rating') {
      setMinRating(0);
    } else if (type === 'sort') {
      setSortBy('popularity.desc');
    }
  };

  const getTitle = () => {
    switch (type) {
      case 'genre':
        return 'Select Genres';
      case 'year':
        return 'Year Range';
      case 'rating':
        return 'Minimum Rating';
      case 'sort':
        return 'Sort By';
      default:
        return 'Filter';
    }
  };

  const renderContent = () => {
    switch (type) {
      case 'genre':
        return (
          <View className="flex-row flex-wrap gap-2">
            {GENRES.map((genre) => {
              const isSelected = selectedGenres.includes(genre.id);
              return (
                <TouchableOpacity
                  key={genre.id}
                  onPress={() => toggleGenre(genre.id)}
                  activeOpacity={0.7}
                  className={`px-4 py-2 rounded-full border ${
                    isSelected
                      ? 'bg-tabActive border-tabActive'
                      : 'bg-transparent border-white/20'
                  }`}
                >
                  <Text
                    className={`text-sm ${
                      isSelected ? 'text-white font-bodyBold' : 'text-textSecondary'
                    }`}
                  >
                    {genre.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        );

      case 'year':
        return (
          <View>
            <Text className="text-textSecondary text-sm mb-4">
              Filter movies by release year
            </Text>
            <View className="flex-row items-center gap-3">
              <View className="flex-1">
                <Text className="text-textTertiary text-xs mb-2">From</Text>
                <TextInput
                  value={yearFrom}
                  onChangeText={setYearFrom}
                  placeholder="1990"
                  placeholderTextColor="#6b7280"
                  keyboardType="number-pad"
                  maxLength={4}
                  className="bg-card border border-white/10 rounded-lg px-4 py-3 text-textSecondary text-base"
                />
              </View>
              <Text className="text-textTertiary text-lg mt-6">-</Text>
              <View className="flex-1">
                <Text className="text-textTertiary text-xs mb-2">To</Text>
                <TextInput
                  value={yearTo}
                  onChangeText={setYearTo}
                  placeholder="2026"
                  placeholderTextColor="#6b7280"
                  keyboardType="number-pad"
                  maxLength={4}
                  className="bg-card border border-white/10 rounded-lg px-4 py-3 text-textSecondary text-base"
                />
              </View>
            </View>
          </View>
        );

      case 'rating':
        return (
          <View>
            <Text className="text-textSecondary text-sm mb-4">
              Show movies with minimum rating
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {RATING_OPTIONS.map((option) => {
                const isSelected = minRating === option.value;
                return (
                  <TouchableOpacity
                    key={option.value}
                    onPress={() => setMinRating(option.value)}
                    activeOpacity={0.7}
                    className={`px-4 py-2 rounded-full border ${
                      isSelected
                        ? 'bg-tabActive border-tabActive'
                        : 'bg-transparent border-white/20'
                    }`}
                  >
                    <Text
                      className={`text-sm ${
                        isSelected ? 'text-white font-bodyBold' : 'text-textSecondary'
                      }`}
                    >
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        );

      case 'sort':
        return (
          <View>
            <Text className="text-textSecondary text-sm mb-4">
              Sort movies by
            </Text>
            <View className="gap-3">
              {SORT_OPTIONS.map((option) => {
                const isSelected = sortBy === option.value;
                return (
                  <TouchableOpacity
                    key={option.value}
                    onPress={() => setSortBy(option.value)}
                    activeOpacity={0.7}
                    className={`px-4 py-3 rounded-lg border flex-row items-center justify-between ${
                      isSelected
                        ? 'bg-primary/20 border-primary'
                        : 'bg-card border-white/10'
                    }`}
                  >
                    <Text
                      className={`text-base ${
                        isSelected ? 'text-primary font-bodyBold' : 'text-textSecondary'
                      }`}
                    >
                      {option.label}
                    </Text>
                    {isSelected && (
                      <Ionicons name="checkmark-circle" size={20} color="#ffffff" />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        );

      default:
        return null;
    }
  };

  if (!type) return null;

  return (
    <Modal
      visible={isVisible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      {/* Backdrop */}
      <Pressable
        className="flex-1 bg-black/60"
        onPress={onClose}
        style={{ justifyContent: 'flex-end' }}
      >
        {/* Bottom Sheet Content */}
        <Pressable onPress={(e) => e.stopPropagation()}>
          <View className="bg-background rounded-t-3xl border-t border-white/10 max-h-[80vh]">
            {/* Header */}
            <View className="flex-row items-center justify-between px-4 pt-4 pb-3 border-b border-white/10">
              <TouchableOpacity onPress={handleReset} activeOpacity={0.7}>
                <Text className="text-textTertiary text-base">Reset</Text>
              </TouchableOpacity>
              <Text className="text-text text-lg font-bodyBold">{getTitle()}</Text>
              <TouchableOpacity onPress={onClose} activeOpacity={0.7}>
                <Ionicons name="close" size={24} color="#a3a3a3" />
              </TouchableOpacity>
            </View>

            {/* Content */}
            <ScrollView
              className="px-4 py-6"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 20 }}
            >
              {renderContent()}
            </ScrollView>

            {/* Apply Button */}
            <View className="px-4 py-4 border-t border-white/10">
              <TouchableOpacity
                onPress={handleApply}
                activeOpacity={0.7}
                className="bg-tabActive rounded-lg py-4 items-center"
              >
                <Text className="text-white text-base font-bold">
                  Apply
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
