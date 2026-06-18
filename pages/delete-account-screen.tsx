import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Alert,
  Linking,
} from 'react-native';
import { AlertTriangle, Trash2 } from 'react-native-feather';
import { useNavigation } from '@react-navigation/native';
import LinearHeader from '../components/common/header';
import { useAuth } from '../context/auth-context';
import { BASEURL } from '../config/config';

const DeleteAccountScreen = () => {
  const navigation = useNavigation<any>();
  const { userInfo } = useAuth();

  const handleDeletePress = () => {
    Alert.alert(
      "Delete Account",
      "Are you sure you want to delete your account? This action cannot be undone and all your data will be permanently removed.",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive",
          onPress: performDeletion
        }
      ]
    );
  };

  const performDeletion = async () => {
    const userId = userInfo?.user_id || userInfo?.id || '';
    const url = `${BASEURL}/index.php?type=delete_account&user_id=${userId}`;
    
    try {
      await Linking.openURL(url);
    } catch (error) {
      console.error('Failed to open deletion URL:', error);
      Alert.alert("Error", "Unable to open the deletion page. Please contact support.");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearHeader title="તમારું એકાઉન્ટ કાઢી નાખો" subtitle="Delete Account" />
      
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.iconContainer}>
          <AlertTriangle stroke="#EF4444" width={80} height={80} strokeWidth={1.5} />
        </View>
        
        <Text style={styles.title}>We're sorry to see you go</Text>
        <Text style={styles.description}>
          Deleting your account is permanent. When you delete your Family Book account, your profile, photos, and all other data will be permanently removed.
        </Text>
        
        <View style={styles.warningBox}>
          <Text style={styles.warningTitle}>What happens when you delete your account:</Text>
          <View style={styles.warningItem}>
            <Text style={styles.bullet}>•</Text>
            <Text style={styles.warningText}>You will lose access to all family records and digital ID cards.</Text>
          </View>
          <View style={styles.warningItem}>
            <Text style={styles.bullet}>•</Text>
            <Text style={styles.warningText}>Your profile information will be permanently removed from our system.</Text>
          </View>
          <View style={styles.warningItem}>
            <Text style={styles.bullet}>•</Text>
            <Text style={styles.warningText}>This action cannot be reversed or recovered later.</Text>
          </View>
        </View>

        <TouchableOpacity 
          style={styles.deleteButton}
          onPress={handleDeletePress}
          activeOpacity={0.8}
        >
          <Trash2 stroke="#FFFFFF" width={20} height={20} style={{marginRight: 10}} />
          <Text style={styles.deleteButtonText}>Permanently Delete Account</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.cancelButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Text style={styles.cancelButtonText}>I changed my mind</Text>
        </TouchableOpacity>
        
        <View style={styles.bottomSpace} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  content: {
    padding: 24,
    alignItems: 'center',
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#FEF2F2',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    marginTop: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 16,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    color: '#4B5563',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  warningBox: {
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 20,
    width: '100%',
    marginBottom: 40,
    borderWidth: 1,
    borderColor: '#FEE2E2',
  },
  warningTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 15,
  },
  warningItem: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  bullet: {
    marginRight: 10,
    color: '#EF4444',
    fontSize: 18,
    lineHeight: 20,
  },
  warningText: {
    fontSize: 14,
    color: '#4B5563',
    flex: 1,
    lineHeight: 20,
  },
  deleteButton: {
    backgroundColor: '#EF4444',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    width: '100%',
    marginBottom: 16,
    elevation: 3,
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  deleteButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  cancelButton: {
    paddingVertical: 12,
  },
  cancelButtonText: {
    color: '#6B7280',
    fontSize: 16,
    fontWeight: '600',
  },
  bottomSpace: {
    height: 40,
  }
});

export default DeleteAccountScreen;
