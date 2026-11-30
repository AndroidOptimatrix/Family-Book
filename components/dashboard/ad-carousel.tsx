
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  Dimensions,
  Animated,
  FlatList,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { Advertisement } from '../../types/dashboard.types';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width - 40;
const CARD_HEIGHT = 250;
const AUTO_SLIDE_INTERVAL = 4000;
const DUPLICATE_COUNT = 5;

interface AdCarouselProps {
  advertisements: Advertisement[];
}

const AdCarousel: React.FC<AdCarouselProps> = ({ advertisements }) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  const flatListRef = useRef<FlatList<Advertisement>>(null);

  // Actual position inside the duplicated FlatList data.
  const actualIndexRef = useRef(0);

  const isUserDraggingRef = useRef(false);
  const isAutoScrollingRef = useRef(false);

  const total = advertisements.length;

  // Create 5 copies for a larger continuous scrolling buffer.
  const loopData = useMemo(() => {
    if (total <= 1) {
      return advertisements;
    }

    return Array.from(
      { length: DUPLICATE_COUNT },
      () => advertisements,
    ).flat();
  }, [advertisements, total]);

  // Start at the third copy (middle).
  const initialIndex = total > 1 ? total * 2 : 0;

  // Update the visible advertisement index.
  const updateCurrentIndex = useCallback(
    (index: number) => {
      if (total === 0) return;

      const normalizedIndex = ((index % total) + total) % total;

      setCurrentIndex(normalizedIndex);
    },
    [total],
  );

  // Keep the scroll position inside the middle copies.
  // Repositioning is immediate and does not animate backwards.
  const normalizeScrollPosition = useCallback(
    (index: number) => {
      if (total <= 1) return index;

      let newIndex = index;

      if (newIndex >= total * 4) {
        newIndex -= total * 2;
      } else if (newIndex < total) {
        newIndex += total * 2;
      }

      if (newIndex !== index) {
        actualIndexRef.current = newIndex;

        flatListRef.current?.scrollToOffset({
          offset: newIndex * CARD_WIDTH,
          animated: false,
        });
      }

      return newIndex;
    },
    [total],
  );

  // Handle completed scrolling (automatic and manual).
  const handleMomentumScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (total <= 1) {
        isAutoScrollingRef.current = false;
        isUserDraggingRef.current = false;
        return;
      }

      const offsetX = event.nativeEvent.contentOffset.x;

      const index = Math.round(offsetX / CARD_WIDTH);

      // Normalize only near the outer copies.
      const finalIndex = normalizeScrollPosition(index);

      actualIndexRef.current = finalIndex;

      updateCurrentIndex(finalIndex);

      isAutoScrollingRef.current = false;
      isUserDraggingRef.current = false;
    },
    [total, normalizeScrollPosition, updateCurrentIndex],
  );

  // Automatic forward scrolling.
  useEffect(() => {
    if (total <= 1) return;

    const interval = setInterval(() => {
      if (isUserDraggingRef.current || isAutoScrollingRef.current) {
        return;
      }

      isAutoScrollingRef.current = true;

      const nextIndex = actualIndexRef.current + 1;

      // Update actual position immediately.
      actualIndexRef.current = nextIndex;

      flatListRef.current?.scrollToOffset({
        offset: nextIndex * CARD_WIDTH,
        animated: true,
      });
    }, AUTO_SLIDE_INTERVAL);

    return () => clearInterval(interval);
  }, [total]);

  // Initialize or reset when advertisements change.
  useEffect(() => {
    actualIndexRef.current = initialIndex;

    setCurrentIndex(0);

    isAutoScrollingRef.current = false;
    isUserDraggingRef.current = false;

    const frame = requestAnimationFrame(() => {
      flatListRef.current?.scrollToOffset({
        offset: initialIndex * CARD_WIDTH,
        animated: false,
      });
    });

    return () => cancelAnimationFrame(frame);
  }, [advertisements, initialIndex]);

  const renderItem = useCallback(
    ({ item }: { item: Advertisement }) => (
      <View style={styles.imageContainer}>
        <Image
          source={{
            uri:
              item.image ||
              'https://images.unsplash.com/photo-1511988617509-a57c8a288659?w=400&h=250&fit=crop',
          }}
          style={styles.adImage}
          resizeMode="contain"
        />
      </View>
    ),
    [],
  );

  if (total === 0) {
    return (
      <View style={styles.staticContainer}>
        <View style={styles.borderedContainer}>
          <Image
            source={{
              uri: 'https://images.unsplash.com/photo-1511988617509-a57c8a288659?w=400&h=250&fit=crop',
            }}
            style={styles.adImage}
            resizeMode="contain"
          />

          <View style={styles.emptyOverlay}>
            <Text style={styles.emptyText}>
              No Advertisements Available
            </Text>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.staticContainer}>
      <View style={styles.borderedContainer}>
        <Animated.FlatList
          ref={flatListRef}
          data={loopData}
          renderItem={renderItem}
          keyExtractor={(item, index) =>
            `${item.image || 'ad'}-${index}`
          }
          horizontal
          showsHorizontalScrollIndicator={false}
          pagingEnabled
          snapToInterval={CARD_WIDTH}
          snapToAlignment="start"
          decelerationRate="fast"
          scrollEventThrottle={16}
          initialScrollIndex={initialIndex}
          getItemLayout={(_, index) => ({
            length: CARD_WIDTH,
            offset: CARD_WIDTH * index,
            index,
          })}
          onMomentumScrollEnd={handleMomentumScrollEnd}
          onScrollBeginDrag={() => {
            isUserDraggingRef.current = true;
            isAutoScrollingRef.current = false;
          }}
          onScrollEndDrag={(event) => {
            // Keep the actual position updated during manual swiping.
            const index = Math.round(
              event.nativeEvent.contentOffset.x / CARD_WIDTH,
            );

            actualIndexRef.current = index;
          }}
          onScrollToIndexFailed={(info) => {
            flatListRef.current?.scrollToOffset({
              offset: info.index * CARD_WIDTH,
              animated: false,
            });
          }}
          windowSize={7}
          initialNumToRender={Math.min(loopData.length, 7)}
          maxToRenderPerBatch={7}
          removeClippedSubviews={false}
          bounces={false}
          overScrollMode="never"
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  staticContainer: {
    position: 'relative',
  },
  borderedContainer: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(19, 19, 19, 0.08)',
    elevation: 0,
    shadowOpacity: 0,
  },
  imageContainer: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
  },
  adImage: {
    width: '100%',
    height: '100%',
  },
  emptyOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
});

export default AdCarousel;
