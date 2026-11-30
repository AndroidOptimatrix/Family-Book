import React, { useState } from 'react';
import {
    ActivityIndicator,
    Image,
    RefreshControl,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import useCommitteeMembers from '../hooks/useCommitteeMembers';
import LinearHeader from '../components/common/header';
import ImageViewerModal from '../components/common/image-viewer-modal';
import { CommitteeMember } from '../types/committee-member.types';
import { LIVEURL } from '../config/config';

const getImageUri = (image: string): string => {
    if (/^https?:\/\//i.test(image)) {
        const path = image.match(/^https?:\/\/[^/]+(\/.*)$/i)?.[1];
        return path?.startsWith('/familybook/uploads/')
            ? `${LIVEURL.replace(/\/+$/, '')}${path}`
            : image;
    }

    return `${LIVEURL.replace(/\/+$/, '')}/${image.replace(/^\/+/, '')}`;
};

const CommitteeMemberScreen: React.FC = () => {
    const { members, loading, error, refetch } = useCommitteeMembers();
    const [selectedImage, setSelectedImage] = useState<string | null>(null);

    const openImageViewer = (image: string) => {
        setSelectedImage(getImageUri(image));
    };

    return (
        <SafeAreaView style={styles.container}>
            <LinearHeader title="સમિતિના સભ્યો" subtitle="Committee Members" />
            <ScrollView
                refreshControl={
                    <RefreshControl refreshing={loading && members.length > 0} onRefresh={refetch} />
                }
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.summary}>
                    <Text style={styles.summaryTitle}>Committee Members</Text>
                    <Text style={styles.memberCount}>{members.length}</Text>
                    <Text style={styles.summarySubtitle}>Members</Text>
                </View>

                {loading && members.length === 0 ? (
                    <View style={styles.messageContainer}>
                        <ActivityIndicator size="large" color="#4F46E5" />
                        <Text style={styles.messageText}>Loading committee members...</Text>
                    </View>
                ) : error && members.length === 0 ? (
                    <View style={styles.messageContainer}>
                        <Text style={styles.errorText}>{error}</Text>
                    </View>
                ) : members.length === 0 ? (
                    <View style={styles.messageContainer}>
                        <Text style={styles.messageText}>No committee members found.</Text>
                    </View>
                ) : (
                    <>
                        {error ? <Text style={styles.inlineError}>{error}</Text> : null}
                        <View style={styles.membersList}>
                            {members.map((member: CommitteeMember) => {
                                const imageUri = getImageUri(member.image);
                                return (
                                    <View key={member.id} style={styles.memberCard}>
                                        <TouchableOpacity
                                            activeOpacity={0.7}
                                            onPress={() => openImageViewer(member.image)}
                                            disabled={!member.image}
                                        >
                                            <Image source={{ uri: imageUri }} style={styles.memberAvatar} />
                                        </TouchableOpacity>
                                        <View style={styles.memberInfo}>
                                            <Text style={styles.memberName} numberOfLines={2}>
                                                {member.name}
                                            </Text>
                                            <Text style={styles.cityText} numberOfLines={1}>
                                                {member.city}
                                            </Text>
                                        </View>
                                        <View style={styles.rankBadge}>
                                            <Text style={styles.rankText}>#{member.rank}</Text>
                                        </View>
                                    </View>
                                );
                            })}
                        </View>
                    </>
                )}
            </ScrollView>

            <ImageViewerModal
                imageUri={selectedImage}
                isVisible={selectedImage !== null}
                onClose={() => setSelectedImage(null)}
            />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    summary: {
        backgroundColor: '#4F46E5',
        padding: 20,
        alignItems: 'center',
    },
    summaryTitle: {
        fontSize: 16,
        color: '#FFFFFF',
        marginTop: 10,
        opacity: 0.9,
    },
    memberCount: {
        fontSize: 36,
        fontWeight: 'bold',
        color: '#FFFFFF',
        marginTop: 5,
    },
    summarySubtitle: {
        fontSize: 14,
        color: '#FFFFFF',
        marginTop: 5,
        opacity: 0.8,
    },
    membersList: {
        paddingHorizontal: 20,
    },
    memberCard: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
        minHeight: 74,
    },
    memberAvatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: '#F3F4F6',
    },
    memberInfo: {
        flex: 1,
        marginLeft: 12,
    },
    memberName: {
        fontSize: 18,
        fontWeight: '600',
        color: '#1F2937',
    },
    cityText: {
        fontSize: 14,
        color: '#6B7280',
        marginTop: 4,
    },
    rankBadge: {
        borderRadius: 14,
        backgroundColor: '#EEF2FF',
        paddingHorizontal: 10,
        paddingVertical: 6,
        marginLeft: 8,
    },
    rankText: {
        color: '#4F46E5',
        fontSize: 14,
        fontWeight: '600',
    },
    messageContainer: {
        padding: 32,
        alignItems: 'center',
    },
    messageText: {
        fontSize: 16,
        color: '#666666',
        marginTop: 12,
        textAlign: 'center',
    },
    errorText: {
        fontSize: 16,
        color: '#B91C1C',
        textAlign: 'center',
    },
    inlineError: {
        color: '#B91C1C',
        fontSize: 14,
        paddingHorizontal: 20,
        paddingTop: 12,
    },
});

export default CommitteeMemberScreen;
