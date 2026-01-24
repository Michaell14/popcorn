import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActionSheetIOS,
  Platform,
  Alert,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Movie, UserMovie } from '../../types';
import { getPosterUrl, formatRuntime, formatReleaseDate } from '../../services/tmdb';
import { formatRelativeDate } from '../../utils/formatting';
import { SPACING } from '../../constants/spacing';
import RatingBadge from '../ui/RatingBadge';

interface MovieListItemProps {
  movie: Movie;
  userMovie: UserMovie;
  listType: 'watched' | 'bookmarked' | 'avoided';
  onPress: () => void;
  onRemove: () => void;
  onUpdateRating?: () => void;
  onMoveToList?: (targetList: 'watched' | 'bookmarked' | 'avoided') => void;
}

export default function MovieListItem({
  movie,
  userMovie,
  listType,
  onPress,
  onRemove,
  onUpdateRating,
  onMoveToList,
}: MovieListItemProps) {
  const { status, rating, watched_date, created_at } = userMovie;
  const [menuVisible, setMenuVisible] = useState(false);
  const [imageError, setImageError] = useState(false);

  const handleMenuPress = () => {
    if (Platform.OS === 'ios') {
      showIOSActionSheet();
    } else {
      setMenuVisible(true);
    }
  };

  const showIOSActionSheet = () => {
    const options: string[] = [];
    const callbacks: (() => void)[] = [];

    // Edit Rating (for watched movies, or bookmarked movies with a rating)
    if ((listType === 'watched' || (listType === 'bookmarked' && rating)) && onUpdateRating) {
      options.push('Edit Rating');
      callbacks.push(handleEditRating);
    }

    // Move to other lists (only for watched and avoided, not bookmarked)
    if (listType === 'avoided' && onMoveToList) {
      options.push('Move to Watched');
      callbacks.push(() => onMoveToList('watched'));
    }

    if (listType === 'watched' && onMoveToList) {
      options.push('Move to Avoided');
      callbacks.push(() => onMoveToList('avoided'));
    }

    // Remove/Unbookmark from list
    if (listType === 'bookmarked') {
      options.push('Unbookmark');
    } else {
      options.push('Remove from List');
    }
    callbacks.push(handleRemoveConfirmation);

    // Cancel
    options.push('Cancel');

    const destructiveButtonIndex = options.length - 2; // "Remove from List" or "Unbookmark"
    const cancelButtonIndex = options.length - 1;

    ActionSheetIOS.showActionSheetWithOptions(
      {
        options,
        destructiveButtonIndex,
        cancelButtonIndex,
        title: movie.title,
      },
      (buttonIndex) => {
        if (buttonIndex < callbacks.length) {
          callbacks[buttonIndex]();
        }
      }
    );
  };

  const handleEditRating = () => {
    if (!onUpdateRating) return;
    onUpdateRating();
  };

  const handleRemoveConfirmation = () => {
    const title = listType === 'bookmarked' ? 'Unbookmark Movie' : 'Remove Movie';
    const message = listType === 'bookmarked' 
      ? `Remove "${movie.title}" from your bookmarks?`
      : `Remove "${movie.title}" from ${listType} list?`;
    const buttonText = listType === 'bookmarked' ? 'Unbookmark' : 'Remove';
    
    Alert.alert(
      title,
      message,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: buttonText,
          style: 'destructive',
          onPress: onRemove,
        },
      ]
    );
  };

  const handleAndroidMenuAction = (action: string) => {
    setMenuVisible(false);
    setTimeout(() => {
      switch (action) {
        case 'editRating':
          handleEditRating();
          break;
        case 'moveToWatched':
          onMoveToList?.('watched');
          break;
        case 'moveToAvoided':
          onMoveToList?.('avoided');
          break;
        case 'remove':
          handleRemoveConfirmation();
          break;
      }
    }, 300);
  };

  return (
    <>
      <TouchableOpacity
        onPress={onPress}
        className="bg-card rounded-xl flex-row"
        style={styles.cardContainer}
        activeOpacity={0.7}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel={`${movie.title}, ${formatReleaseDate(movie.release_date)}`}
        accessibilityHint="View movie details"
      >
        {/* Poster */}
        <View className="rounded-lg overflow-hidden bg-gray-800 mr-3" style={styles.posterContainer}>
          {movie.poster_path && !imageError ? (
            <Image
              source={{ uri: getPosterUrl(movie.poster_path, 'small') }}
              style={styles.posterImage}
              resizeMode="cover"
              onError={() => setImageError(true)}
            />
          ) : (
            <View style={styles.posterPlaceholder}>
              <Ionicons name="film-outline" size={24} color="#6b7280" />
            </View>
          )}
        </View>

        {/* Details */}
        <View className="flex-1">
          {/* Title */}
          <Text className="text-text font-bodyBold text-base" numberOfLines={2}>
            {movie.title}
          </Text>

          {/* Year | Runtime */}
          <Text className="text-textSecondary text-xs mt-1">
            {formatReleaseDate(movie.release_date)}
            {movie.runtime > 0 && ` | ${formatRuntime(movie.runtime)}`}
          </Text>

          {/* Genres */}
          {movie.genres && movie.genres.length > 0 && (() => {
            const validGenres = movie.genres.filter(g => g && typeof g === 'string' && g.trim());
            return validGenres.length > 0 ? (
              <Text className="text-textSecondary text-xs mt-0.5" numberOfLines={1}>
                {validGenres.slice(0, 2).join(', ')}
              </Text>
            ) : null;
          })()}

          {/* Status-specific info */}
          <View className="mt-2">
            {status === 'watched' && watched_date && (
              <Text className="text-textTertiary text-xs">
                Watched {formatRelativeDate(watched_date)}
              </Text>
            )}

            {status === 'bookmarked' && (
              <Text className="text-textTertiary text-xs">
                Added {formatRelativeDate(created_at)}
              </Text>
            )}

            {status === 'avoided' && created_at && (
              <Text className="text-textTertiary text-xs">
                Avoided {formatRelativeDate(created_at)}
              </Text>
            )}
          </View>
        </View>

        {/* Right side - Rating + Menu */}
        <View className="items-end justify-between ml-2" style={styles.rightColumn}>
          {/* Rating badge */}
          {rating && (
            <View className="mb-2">
              <RatingBadge rating={rating} size="small" />
            </View>
          )}

          {/* Three-dot menu */}
          <TouchableOpacity
            onPress={handleMenuPress}
            className="p-2"
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="More options"
            accessibilityHint="Open menu to edit or remove this movie"
          >
            <Ionicons name="ellipsis-vertical" size={20} color="#a3a3a3" />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>

      {/* Android Action Menu Modal */}
      {Platform.OS === 'android' && (
        <Modal
          visible={menuVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setMenuVisible(false)}
        >
          <TouchableOpacity
            className="flex-1 bg-black/50 justify-end"
            activeOpacity={1}
            onPress={() => setMenuVisible(false)}
          >
            <View className="bg-card rounded-t-3xl">
              {/* Header */}
              <View className="p-4 border-b border-border/30">
                <Text className="text-text font-bodyBold text-lg" numberOfLines={2}>
                  {movie.title}
                </Text>
              </View>

              {/* Menu Options */}
              <View className="pb-4">
                {/* Edit Rating (for watched movies, or bookmarked movies with a rating) */}
                {(listType === 'watched' || (listType === 'bookmarked' && rating)) && onUpdateRating && (
                  <TouchableOpacity
                    className="px-4 py-4 border-b border-border/30"
                    onPress={() => handleAndroidMenuAction('editRating')}
                    activeOpacity={0.7}
                  >
                    <View className="flex-row items-center">
                      <Ionicons name="star-outline" size={20} color="#ffffff" />
                      <Text className="text-text text-base ml-3">Edit Rating</Text>
                    </View>
                  </TouchableOpacity>
                )}

                {/* Move to Watched (only for avoided list) */}
                {listType === 'avoided' && onMoveToList && (
                  <TouchableOpacity
                    className="px-4 py-4 border-b border-border/30"
                    onPress={() => handleAndroidMenuAction('moveToWatched')}
                    activeOpacity={0.7}
                  >
                    <View className="flex-row items-center">
                      <Ionicons name="checkmark-circle-outline" size={20} color="#ffffff" />
                      <Text className="text-text text-base ml-3">Move to Watched</Text>
                    </View>
                  </TouchableOpacity>
                )}

                {/* Move to Avoided (only for watched list) */}
                {listType === 'watched' && onMoveToList && (
                  <TouchableOpacity
                    className="px-4 py-4 border-b border-border/30"
                    onPress={() => handleAndroidMenuAction('moveToAvoided')}
                    activeOpacity={0.7}
                  >
                    <View className="flex-row items-center">
                      <Ionicons name="close-circle-outline" size={20} color="#ffffff" />
                      <Text className="text-text text-base ml-3">Move to Avoided</Text>
                    </View>
                  </TouchableOpacity>
                )}

                {/* Remove/Unbookmark from List */}
                <TouchableOpacity
                  className="px-4 py-4 border-b border-border/30"
                  onPress={() => handleAndroidMenuAction('remove')}
                  activeOpacity={0.7}
                >
                  <View className="flex-row items-center">
                    <Ionicons name={listType === 'bookmarked' ? 'bookmark-outline' : 'trash-outline'} size={20} color="#ef4444" />
                    <Text className="text-error text-base ml-3">
                      {listType === 'bookmarked' ? 'Unbookmark' : 'Remove from List'}
                    </Text>
                  </View>
                </TouchableOpacity>

                {/* Cancel */}
                <TouchableOpacity
                  className="px-4 py-4"
                  onPress={() => setMenuVisible(false)}
                  activeOpacity={0.7}
                >
                  <Text className="text-textSecondary text-base text-center">Cancel</Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableOpacity>
        </Modal>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    padding: SPACING.cardPadding,
    marginBottom: SPACING.cardMargin,
    marginHorizontal: SPACING.screenHorizontal,
  },
  posterContainer: {
    width: SPACING.posterWidth,
    height: SPACING.posterHeight,
    alignSelf: 'flex-start',
  },
  posterImage: {
    width: SPACING.posterWidth,
    height: SPACING.posterHeight,
  },
  posterPlaceholder: {
    width: SPACING.posterWidth,
    height: SPACING.posterHeight,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1f2937', // gray-800
  },
  rightColumn: {
    minHeight: SPACING.posterHeight,
  },
});
