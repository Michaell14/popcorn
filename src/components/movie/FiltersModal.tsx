import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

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
  { value: 5, label: '5+' },
  { value: 6, label: '6+' },
  { value: 7, label: '7+' },
  { value: 8, label: '8+' },
  { value: 9, label: '9+' },
];

export interface MovieFilters {
  genres: number[];
  yearFrom?: number;
  yearTo?: number;
  minRating: number;
  sortBy: string;
}

interface FiltersModalProps {
  visible: boolean;
  onClose: () => void;
  onApply: (filters: MovieFilters) => void;
  initialFilters?: MovieFilters;
}

export function FiltersModal({
  visible,
  onClose,
  onApply,
  initialFilters,
}: FiltersModalProps) {
  const [selectedGenres, setSelectedGenres] = useState<number[]>(
    initialFilters?.genres || []
  );
  const [yearFrom, setYearFrom] = useState<string>(
    initialFilters?.yearFrom?.toString() || ''
  );
  const [yearTo, setYearTo] = useState<string>(
    initialFilters?.yearTo?.toString() || ''
  );
  const [minRating, setMinRating] = useState<number>(
    initialFilters?.minRating || 0
  );
  const [sortBy, setSortBy] = useState<string>(
    initialFilters?.sortBy || 'popularity.desc'
  );

  // Reset to initial filters when modal opens
  useEffect(() => {
    if (visible && initialFilters) {
      setSelectedGenres(initialFilters.genres || []);
      setYearFrom(initialFilters.yearFrom?.toString() || '');
      setYearTo(initialFilters.yearTo?.toString() || '');
      setMinRating(initialFilters.minRating || 0);
      setSortBy(initialFilters.sortBy || 'popularity.desc');
    }
  }, [visible, initialFilters]);

  const toggleGenre = (genreId: number) => {
    setSelectedGenres((prev) =>
      prev.includes(genreId)
        ? prev.filter((id) => id !== genreId)
        : [...prev, genreId]
    );
  };

  const handleReset = () => {
    setSelectedGenres([]);
    setYearFrom('');
    setYearTo('');
    setMinRating(0);
    setSortBy('popularity.desc');
  };

  const handleApply = () => {
    // Validate year inputs
    const fromYear = yearFrom ? parseInt(yearFrom) : undefined;
    const toYear = yearTo ? parseInt(yearTo) : undefined;

    if (fromYear && toYear && fromYear > toYear) {
      Alert.alert('Invalid Year Range', 'Start year must be before end year');
      return;
    }

    const filters: MovieFilters = {
      genres: selectedGenres,
      yearFrom: fromYear,
      yearTo: toYear,
      minRating,
      sortBy,
    };

    onApply(filters);
    onClose();
  };

  const getActiveFilterCount = () => {
    let count = 0;
    if (selectedGenres.length > 0) count++;
    if (yearFrom || yearTo) count++;
    if (minRating > 0) count++;
    if (sortBy !== 'popularity.desc') count++;
    return count;
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView className="flex-1 bg-background" edges={['top']}>
        {/* Header */}
        <View className="flex-row items-center justify-between px-4 py-3 border-b border-white/10">
          <TouchableOpacity onPress={onClose} activeOpacity={0.7}>
            <Ionicons name="close" size={28} color="#ffffff" />
          </TouchableOpacity>
          <Text className="text-text text-lg font-bodyBold">Filters</Text>
          <TouchableOpacity onPress={handleReset} activeOpacity={0.7}>
            <Text className="text-primary text-base">Reset</Text>
          </TouchableOpacity>
        </View>

        <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
          {/* Genres Section */}
          <View className="px-4 py-6 border-b border-white/10">
            <Text className="text-text text-base font-bodyBold mb-3">
              Genres
            </Text>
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
                        ? 'bg-primary border-primary'
                        : 'bg-transparent border-white/20'
                    }`}
                  >
                    <Text
                      className={`text-sm ${
                        isSelected ? 'text-background font-semibold' : 'text-textSecondary'
                      }`}
                    >
                      {genre.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Year Range Section */}
          <View className="px-4 py-6 border-b border-white/10">
            <Text className="text-text text-base font-bodyBold mb-3">
              Year Range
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
                  placeholder="2024"
                  placeholderTextColor="#6b7280"
                  keyboardType="number-pad"
                  maxLength={4}
                  className="bg-card border border-white/10 rounded-lg px-4 py-3 text-textSecondary text-base"
                />
              </View>
            </View>
          </View>

          {/* Minimum Rating Section */}
          <View className="px-4 py-6 border-b border-white/10">
            <Text className="text-text text-base font-bodyBold mb-3">
              Minimum Rating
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
                        ? 'bg-primary border-primary'
                        : 'bg-transparent border-white/20'
                    }`}
                  >
                    <Text
                      className={`text-sm ${
                        isSelected ? 'text-background font-semibold' : 'text-textSecondary'
                      }`}
                    >
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Sort By Section */}
          <View className="px-4 py-6">
            <Text className="text-text text-base font-bodyBold mb-3">
              Sort By
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {SORT_OPTIONS.map((option) => {
                const isSelected = sortBy === option.value;
                return (
                  <TouchableOpacity
                    key={option.value}
                    onPress={() => setSortBy(option.value)}
                    activeOpacity={0.7}
                    className={`px-4 py-2 rounded-full border ${
                      isSelected
                        ? 'bg-primary border-primary'
                        : 'bg-transparent border-white/20'
                    }`}
                  >
                    <Text
                      className={`text-sm ${
                        isSelected ? 'text-background font-semibold' : 'text-textSecondary'
                      }`}
                    >
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </ScrollView>

        {/* Apply Button */}
        <View className="px-4 py-4 border-t border-white/10 bg-card">
          <TouchableOpacity
            onPress={handleApply}
            activeOpacity={0.7}
            className="bg-primary rounded-lg py-4 items-center"
          >
            <Text className="text-background text-base font-bold">
              Apply Filters
              {getActiveFilterCount() > 0 && ` (${getActiveFilterCount()})`}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  );
}
