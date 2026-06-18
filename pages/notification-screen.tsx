// screens/NotificationScreen.tsx
import React, { useCallback, useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    SafeAreaView,
    FlatList,
    Image,
    TouchableOpacity,
    RefreshControl,
    ActivityIndicator,
    Platform,
    Dimensions,
} from 'react-native';
import LinearHeader from '../components/common/header';
import useNotifications from '../hooks/useNotifications';
import { Notification } from '../types/notification.types';
import ImageViewerModal from '../components/common/image-viewer-modal';
import { Bell, Calendar, Heart } from 'react-native-feather';

const { width } = Dimensions.get("window");

// Custom hook to get image dimensions
const useImageDimensions = (uri: string) => {
    const [dimensions, setDimensions] = useState<{ width: number, height: number } | null>(null);

    useEffect(() => {
        if (uri) {
            Image.getSize(uri,
                (imgWidth, imgHeight) => {
                    setDimensions({ width: imgWidth, height: imgHeight });
                },
                (error) => {
                    console.error('Error getting image dimensions:', error);
                    setDimensions({ width: 1, height: 1 });
                }
            );
        }
    }, [uri]);

    return dimensions;
};

// Component for image with dynamic height (must be outside NotificationScreen to avoid hooks-called-conditionally error)
const DynamicImage = ({ uri }: { uri: string }) => {
    const dimensions = useImageDimensions(uri);

    if (!dimensions) {
        return (
            <View style={[styles.imageContainer, { height: width }]}>
                <ActivityIndicator size="small" color="#3B82F6" />
            </View>
        );
    }

    const aspectRatio = dimensions.width / dimensions.height;
    const calculatedHeight = Math.min(width / aspectRatio, width * 1.5);

    return (
        <Image
            source={{ uri }}
            style={[styles.notificationImage, { height: calculatedHeight }]}
            resizeMode="cover"
        />
    );
};

const NotificationScreen: React.FC = () => {
    const {
        loading,
        loadingMore,
        notifications,
        error,
        hasMore,
        refreshing,
        loadMore,
        refresh,
        toggleLike
    } = useNotifications();

    // Local state for notifications to handle immediate UI updates
    const [localNotifications, setLocalNotifications] = useState<Notification[]>(notifications || []);
    
    // Ref to prevent multiple onEndReached calls
    const onEndReachedCalledDuringMomentum = useRef(true);

    // Ref to track notification IDs with in-flight like/dislike API calls
    const processingIdsRef = useRef<Set<string>>(new Set());
    
    // State for image viewer
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const [isImageViewerVisible, setIsImageViewerVisible] = useState(false);

    // Update local notifications when the hook notifications change,
    // but preserve optimistic updates for in-flight toggles
    useEffect(() => {
        if (notifications) {
            if (processingIdsRef.current.size > 0) {
                // Merge: keep local version for in-flight items, use hook version for the rest
                setLocalNotifications(prev => {
                    return notifications.map(notif => {
                        if (processingIdsRef.current.has(notif.id.toString())) {
                            const localVersion = prev.find(ln => ln.id === notif.id);
                            return localVersion || notif;
                        }
                        return notif;
                    });
                });
            } else {
                setLocalNotifications(notifications);
            }
        }
    }, [notifications]);

    const onRefresh = useCallback(async () => {
        await refresh();
    }, [refresh]);

    const formatDate = (dateString: string): string => {
        if (!dateString) return '';
        const parts = dateString.split('-');
        if (parts.length === 3) {
            const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            const monthIndex = parseInt(parts[1]) - 1;
            return `${parts[0]} ${months[monthIndex]}, ${parts[2]}`;
        }
        return dateString;
    };

    const handleLoadMore = useCallback(() => {
        if (!hasMore || loadingMore || loading) return;
        
        if (onEndReachedCalledDuringMomentum.current) {
            loadMore();
            onEndReachedCalledDuringMomentum.current = false;
        }
    }, [hasMore, loadingMore, loading, loadMore]);

    const onMomentumScrollBegin = useCallback(() => {
        onEndReachedCalledDuringMomentum.current = true;
    }, []);

    // Handle image press
    const handleImagePress = (imageUri: string) => {
        setSelectedImage(imageUri);
        setIsImageViewerVisible(true);
    };

    // Close image viewer
    const closeImageViewer = () => {
        setIsImageViewerVisible(false);
        setSelectedImage(null);
    };

    async function handleNotificationLikeToggle(item: Notification) {
        const itemId = item.id.toString();

        // Prevent double-taps while a toggle is already in-flight for this item
        if (processingIdsRef.current.has(itemId)) return;

        // Mark this notification as being processed
        processingIdsRef.current.add(itemId);

        // Save original values for potential revert
        const originalReacted = item.user_reacted;
        const originalReactionCount = item.total_reaction;

        // Optimistic update using functional setState (avoids stale closures)
        setLocalNotifications(prev => prev.map(notif => {
            if (notif.id.toString() === itemId) {
                const wasLiked = notif.user_reacted === 'Yes';
                const currentReactions = parseInt(notif.total_reaction) || 0;
                return {
                    ...notif,
                    user_reacted: wasLiked ? 'No' : 'Yes',
                    total_reaction: wasLiked
                        ? Math.max(0, currentReactions - 1).toString()
                        : (currentReactions + 1).toString(),
                };
            }
            return notif;
        }));

        // Call the API
        try {
            const success = await toggleLike(itemId);
            if (!success) {
                // API returned failure, revert to original values
                setLocalNotifications(prev => prev.map(notif => {
                    if (notif.id.toString() === itemId) {
                        return {
                            ...notif,
                            user_reacted: originalReacted,
                            total_reaction: originalReactionCount,
                        };
                    }
                    return notif;
                }));
            }
        } catch (error) {
            // If API call fails, revert the local state
            console.error('Failed to toggle like:', error);
            setLocalNotifications(prev => prev.map(notif => {
                if (notif.id.toString() === itemId) {
                    return {
                        ...notif,
                        user_reacted: originalReacted,
                        total_reaction: originalReactionCount,
                    };
                }
                return notif;
            }));
        } finally {
            // Remove from processing set so future useEffect syncs work normally
            processingIdsRef.current.delete(itemId);
        }
    }

    const renderNotificationItem = ({ item }: { item: Notification }) => {
        const hasReaction = item.user_reacted === 'Yes';
        const reactionCount = parseInt(item.total_reaction) || 0;
        const isMemorial = item.deathnote === 'Yes';

        return (
            <View style={styles.notificationCard}>
                {/* Image Section with Dynamic Height */}
                {item.photo ? (
                    <TouchableOpacity
                        activeOpacity={0.9}
                        onPress={() => handleImagePress(item.photo)}
                        style={styles.imageTouchable}
                    >
                        <DynamicImage uri={item.photo} />
                    </TouchableOpacity>
                ) : (
                    <View style={styles.placeholderImage}>
                        <Bell stroke="#9CA3AF" width={48} height={48} />
                    </View>
                )}

                {/* Content Section */}
                <View style={styles.contentContainer}>
                    <View style={styles.textContainer}>
                        <Text style={styles.notificationTitle}>
                            {item.title}
                        </Text>

                        {item.description ? (
                            <Text style={styles.notificationDescription}>
                                {item.description}
                            </Text>
                        ) : null}

                        <View style={styles.dateRow}>
                            <Calendar stroke="#6B7280" width={14} height={14} />
                            <Text style={styles.dateText}>{formatDate(item.date)}</Text>
                            {isMemorial && (
                                <View style={styles.deathBadge}>
                                    <Text style={styles.deathBadgeText}>Memorial</Text>
                                </View>
                            )}
                        </View>
                    </View>

                    {/* Action Button */}
                    <View style={styles.buttonContainer}>
                        <TouchableOpacity
                            style={[
                                styles.actionButton,
                                isMemorial ? styles.prayButton : styles.likeButton,
                                hasReaction && styles.actionButtonActive,
                                isMemorial && hasReaction && styles.prayButtonActive,
                            ]}
                            activeOpacity={0.7}
                            onPress={() => handleNotificationLikeToggle(item)}
                        >
                            <View style={styles.buttonContent}>
                                {isMemorial ? (
                                    <>
                                        <Text style={styles.prayEmoji}>🙏</Text>
                                        <Text style={[
                                            styles.buttonText,
                                            hasReaction && styles.buttonTextActive
                                        ]}>
                                            {reactionCount > 0 ? `${reactionCount} Prayers` : 'Pray'}
                                        </Text>
                                    </>
                                ) : (
                                    <>
                                        <Heart
                                            stroke={hasReaction ? '#FFFFFF' : '#EF4444'}
                                            width={20}
                                            height={20}
                                            fill={hasReaction ? '#EF4444' : 'none'}
                                        />
                                        <Text style={[
                                            styles.buttonText,
                                            hasReaction && styles.buttonTextActive
                                        ]}>
                                            {reactionCount > 0 ? `${reactionCount} Likes` : 'Like'}
                                        </Text>
                                    </>
                                )}
                            </View>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        );
    };

    const renderFooter = () => {
        if (!loadingMore) return null;

        return (
            <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color="#3B82F6" />
                <Text style={styles.loadingMoreText}>Loading more notifications...</Text>
            </View>
        );
    };

    const renderEmptyState = () => (
        <View style={styles.emptyContainer}>
            <View style={styles.emptyIconContainer}>
                <Bell stroke="#9CA3AF" width={64} height={64} />
            </View>
            <Text style={styles.emptyTitle}>No Notifications</Text>
            <Text style={styles.emptySubtitle}>
                {loading ? 'Loading...' : 'You\'re all caught up! Check back later for updates.'}
            </Text>
        </View>
    );

    const renderErrorState = () => (
        <View style={styles.emptyContainer}>
            <View style={styles.emptyIconContainer}>
                <Bell stroke="#EF4444" width={64} height={64} />
            </View>
            <Text style={styles.emptyTitle}>Error Loading Notifications</Text>
            <Text style={styles.emptySubtitle}>{error}</Text>
            <TouchableOpacity
                style={styles.retryButton}
                onPress={refresh}
                disabled={loading}
            >
                <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <LinearHeader title='તાજેતરની માહિતીઓ' subtitle={`Latest Update`} />

            {loading && !refreshing && localNotifications.length === 0 ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#3B82F6" />
                    <Text style={styles.loadingText}>Loading notifications...</Text>
                </View>
            ) : error ? (
                renderErrorState()
            ) : (
                <FlatList
                    data={localNotifications}
                    extraData={localNotifications}
                    renderItem={renderNotificationItem}
                    keyExtractor={(item) => item.id.toString() || `notification-${Math.random()}`}
                    contentContainerStyle={
                        localNotifications.length === 0 ? styles.emptyListContainer : styles.listContainer
                    }
                    ListEmptyComponent={renderEmptyState}
                    ListFooterComponent={renderFooter}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={onRefresh}
                            colors={['#3B82F6']}
                            tintColor="#3B82F6"
                        />
                    }
                    showsVerticalScrollIndicator={false}
                    onEndReached={handleLoadMore}
                    onEndReachedThreshold={0.5}
                    onMomentumScrollBegin={onMomentumScrollBegin}
                    removeClippedSubviews={false}
                />
            )}

            <ImageViewerModal imageUri={selectedImage} isVisible={isImageViewerVisible} onClose={closeImageViewer} />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F9FAFB',
        paddingBottom: Platform.OS == 'android' ? 30 : 0
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 12,
        fontSize: 16,
        color: '#6B7280',
        textAlign: 'center',
    },
    listContainer: {
        padding: 12,
    },
    emptyListContainer: {
        flex: 1,
    },
    notificationCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        marginBottom: 27,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 3,
        elevation: 2,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#F3F4F6',
    },
    imageTouchable: {
        width: '100%',
    },
    imageContainer: {
        width: '100%',
        backgroundColor: '#F3F4F6',
        justifyContent: 'center',
        alignItems: 'center',
    },
    notificationImage: {
        width: '100%',
        backgroundColor: '#F3F4F6',
    },
    placeholderImage: {
        width: '100%',
        height: width,
        backgroundColor: '#F3F4F6',
        justifyContent: 'center',
        alignItems: 'center',
    },
    contentContainer: {
        padding: 16,
    },
    textContainer: {
        marginBottom: 16,
        alignItems: 'center',
    },
    notificationTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#1F2937',
        marginBottom: 8,
        textAlign: 'center',
    },
    notificationDescription: {
        fontSize: 14,
        color: '#6B7280',
        marginBottom: 12,
        lineHeight: 20,
        textAlign: 'center',
    },
    dateRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 4,
    },
    dateText: {
        fontSize: 13,
        color: '#6B7280',
        marginLeft: 6,
        marginRight: 12,
        textAlign: 'center',
    },
    deathBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
        backgroundColor: '#FEE2E2',
        borderWidth: 1,
        borderColor: '#FECACA',
    },
    deathBadgeText: {
        fontSize: 10,
        fontWeight: '600',
        color: '#DC2626',
        textAlign: 'center',
    },
    buttonContainer: {
        alignItems: 'center',
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        paddingHorizontal: 36,
        borderRadius: 8,
        borderWidth: 1.5,
        minWidth: width * 0.6,
    },
    likeButton: {
        backgroundColor: '#FFFFFF',
        borderColor: '#EF4444',
    },
    prayButton: {
        backgroundColor: '#FFFFFF',
        borderColor: '#8B5CF6',
    },
    actionButtonActive: {
        backgroundColor: '#EF4444',
        borderColor: '#EF4444',
    },
    prayButtonActive: {
        backgroundColor: '#8B5CF6',
        borderColor: '#8B5CF6',
    },
    buttonContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    buttonText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#EF4444',
        textAlign: 'center',
    },
    buttonTextActive: {
        color: '#FFFFFF',
    },
    prayEmoji: {
        fontSize: 18,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 40,
    },
    emptyIconContainer: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: '#F3F4F6',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
    },
    emptyTitle: {
        fontSize: 20,
        fontWeight: '600',
        color: '#1F2937',
        marginBottom: 8,
        textAlign: 'center',
    },
    emptySubtitle: {
        fontSize: 14,
        color: '#6B7280',
        textAlign: 'center',
        lineHeight: 20,
    },
    retryButton: {
        marginTop: 24,
        backgroundColor: '#3B82F6',
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 8,
    },
    retryButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '600',
        textAlign: 'center',
    },
    footerLoader: {
        padding: 20,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingMoreText: {
        marginLeft: 10,
        fontSize: 14,
        color: '#6B7280',
        textAlign: 'center',
    },
});

export default NotificationScreen;