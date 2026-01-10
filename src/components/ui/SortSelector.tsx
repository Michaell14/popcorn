import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SortOption, SortConfig } from '@/utils/sorting';

interface SortSelectorProps {
  options: SortConfig[];
  currentSort: SortOption;
  onSortChange: (sort: SortOption) => void;
}

export default function SortSelector({
  options,
  currentSort,
  onSortChange,
}: SortSelectorProps) {
  const [modalVisible, setModalVisible] = useState(false);

  const currentOption = options.find((opt) => opt.value === currentSort);

  return (
    <>
      {/* Sort button */}
      <TouchableOpacity
        onPress={() => setModalVisible(true)}
        className="flex-row items-center bg-card px-3 py-2 rounded-lg"
        activeOpacity={0.7}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel="Sort options"
      >
        <Ionicons name="funnel-outline" size={16} color="#a3a3a3" />
        <Text className="text-textSecondary text-sm ml-2 font-bodyMedium">
          {currentOption?.label || 'Sort'}
        </Text>
        <Ionicons
          name="chevron-down"
          size={14}
          color="#a3a3a3"
          style={{ marginLeft: 4 }}
        />
      </TouchableOpacity>

      {/* Sort modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
        statusBarTranslucent
      >
        <TouchableOpacity
          className="flex-1 bg-black/50 justify-end"
          activeOpacity={1}
          onPress={() => setModalVisible(false)}
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={(e) => e.stopPropagation()}
          >
            <View className="bg-card rounded-t-3xl max-h-[70%]">
              {/* Header */}
              <View className="flex-row items-center justify-between px-6 py-4 border-b border-border/30">
                <Text className="text-text font-bodyBold text-lg">
                  Sort By
                </Text>
                <TouchableOpacity
                  onPress={() => setModalVisible(false)}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Close sort options"
                >
                  <Ionicons name="close" size={24} color="#a3a3a3" />
                </TouchableOpacity>
              </View>

              {/* Sort options */}
              <ScrollView className="px-2 py-2">
                {options.map((option) => {
                  const isSelected = option.value === currentSort;

                  return (
                    <TouchableOpacity
                      key={option.value}
                      onPress={() => {
                        onSortChange(option.value);
                        setModalVisible(false);
                      }}
                      className={`flex-row items-center justify-between px-4 py-4 rounded-xl ${
                        isSelected ? 'bg-primary/10' : ''
                      }`}
                      activeOpacity={0.7}
                      accessible={true}
                      accessibilityRole="button"
                      accessibilityLabel={`Sort by ${option.label}`}
                      accessibilityState={{ selected: isSelected }}
                    >
                      <View className="flex-row items-center flex-1">
                        <Ionicons
                          name={option.icon as any}
                          size={20}
                          color={isSelected ? '#fbbf24' : '#a3a3a3'}
                        />
                        <Text
                          className={`ml-3 text-base ${
                            isSelected
                              ? 'text-primary font-bodyBold'
                              : 'text-text font-bodyMedium'
                          }`}
                        >
                          {option.label}
                        </Text>
                      </View>

                      {isSelected && (
                        <Ionicons
                          name="checkmark"
                          size={24}
                          color="#fbbf24"
                        />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </>
  );
}
