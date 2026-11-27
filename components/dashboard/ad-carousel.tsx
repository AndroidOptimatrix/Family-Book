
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

interface AdCarouselProps {
  advertisements: Advertisement[];
}

const AdCarousel: React.FC<AdCarouselProps> = ({ advertisements }) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  const flatListRef = useRef<FlatList<Advertisement> | null>(null);
  const scrollX = useRef(new Animated.Value(0)).current;

  const currentIndexRef = useRef(0);
  const isScrollingRef = useRef(false);

  // Duplicate advertisements to create a seamless loop.
  const loopData = useMemo(() => {
    if (advertisements.length <= 1) {
      return advertisements;
    }

    return [
      ...advertisements,
      ...advertisements,
      ...advertisements,
    ];
  }, [advertisements]);

  // Start from the middle set.
  const INITIAL_INDEX =
    advertisements.length > 1 ? advertisements.length : 0;

  const updateIndex = useCallback(
    (index: number) => {
      const total = advertisements.length;

      if (total === 0) return;

      const actualIndex = index % total;

      currentIndexRef.current = actualIndex;
      setCurrentIndex(actualIndex);
    },
    [advertisements.length],
  );

  // Handle scroll completion and silently reposition when necessary.
  const handleMomentumScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetX = event.nativeEvent.contentOffset.x;

      let index = Math.round(offsetX / CARD_WIDTH);

      const total = advertisements.length;

      if (total <= 1) return;

      // When reaching the third copy, move to the middle copy
      // without animation. The displayed advertisement remains the same.
      if (index >= total * 2) {
        index -= total;
        flatListRef.current?.scrollToOffset({
          offset: index * CARD_WIDTH,
          animated: false,
        });
      } else if (index < total) {
        index += total;
        flatListRef.current?.scrollToOffset({
          offset: index * CARD_WIDTH,
          animated: false,
        });
      }

      updateIndex(index);
      isScrollingRef.current = false;
    },
    [advertisements.length, updateIndex],
  );

  // Automatic forward scrolling.
  useEffect(() => {
    if (advertisements.length <= 1) return;

    const interval = setInterval(() => {
      if (isScrollingRef.current) return;

      isScrollingRef.current = true;

      const nextIndex = currentIndexRef.current + 1;

      flatListRef.current?.scrollToOffset({
        offset: nextIndex * CARD_WIDTH,
        animated: true,
      });
    }, AUTO_SLIDE_INTERVAL);

    return () => clearInterval(interval);
  }, [advertisements.length]);

  // Reset carousel when advertisement data changes.
  useEffect(() => {
    currentIndexRef.current = 0;
    setCurrentIndex(0);
    isScrollingRef.current = false;

    requestAnimationFrame(() => {
      flatListRef.current?.scrollToOffset({
        offset: INITIAL_INDEX * CARD_WIDTH,
        animated: false,
      });
    });
  }, [advertisements, INITIAL_INDEX]);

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

  if (advertisements.length === 0) {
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
          initialScrollIndex={INITIAL_INDEX}
          getItemLayout={(_, index) => ({
            length: CARD_WIDTH,
            offset: CARD_WIDTH * index,
            index,
          })}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { x: scrollX } } }],
            { useNativeDriver: true },
          )}
          onMomentumScrollBegin={() => {
            isScrollingRef.current = true;
          }}
          onMomentumScrollEnd={handleMomentumScrollEnd}
          onScrollBeginDrag={() => {
            isScrollingRef.current = true;
          }}
          onScrollEndDrag={() => {
            // Momentum callback will handle the final index.
          }}
          windowSize={5}
          initialNumToRender={Math.min(loopData.length, 5)}
          maxToRenderPerBatch={5}
          removeClippedSubviews={false}
          bounces={false}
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
