import { Avatar, Icon } from '@rneui/base';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Dimensions, FlatList, Keyboard, KeyboardAvoidingView, Modal, Platform, SafeAreaView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import * as Animatable from 'react-native-animatable';

import { BootstrapColors } from '../constant/couleur';
import { darkTheme, lightTheme } from '../constant/theme';
import { ThemeContext } from '../context/ThemeContext';
import { API_BASE_URL } from '../services/eventService';
import ticketService from '../services/ticketService';
import userService from '../services/userService';
import { showToast } from '../utils/toast';

interface ShareTicketModalProps {
  visible: boolean;
  onClose: () => void;
  ticketIdToShare: string | null;
  onShareSuccess: () => void;
}

interface User {
  id: string;
  display_name: string;
  email: string;
  photo_url: string | null;
}

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const ShareTicketModal: React.FC<ShareTicketModalProps> = ({ 
  visible, 
  onClose, 
  ticketIdToShare, 
  onShareSuccess 
}) => {
  const { t } = useTranslation();
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  
  // Memoize styles to prevent unnecessary re-creations
  const styles = useMemo(() => getStyles(currentTheme), [currentTheme]);

  const [searchQuery, setSearchQuery] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [sharing, setSharing] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [isKeyboardVisible, setKeyboardVisible] = useState(false);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isMounted = useRef(true);

  // Keyboard visibility listener
  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener(
      'keyboardDidShow',
      () => {
        setKeyboardVisible(true);
      }
    );
    const keyboardDidHideListener = Keyboard.addListener(
      'keyboardDidHide',
      () => {
        setKeyboardVisible(false);
      }
    );

    return () => {
      keyboardDidHideListener.remove();
      keyboardDidShowListener.remove();
    };
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
        searchTimeoutRef.current = null;
      }
    };
  }, []);

  const fetchUsers = useCallback(async (query: string) => {
    if (!query.trim()) {
      if (isMounted.current) {
        setUsers([]);
      }
      return;
    }
    
    if (!isMounted.current) return;
    
    setLoadingUsers(true);
    try {
      const fetchedUsers = await userService.getAllUsers(query);
      if (isMounted.current) {
        setUsers(fetchedUsers);
      }
    } catch (error) {
      if (isMounted.current) {
        showToast('error', t('shareTicket.errorTitle'), t('shareTicket.errorFetchingUsers'));
        setUsers([]);
      }
    } finally {
      if (isMounted.current) {
        setLoadingUsers(false);
      }
    }
  }, [t]);

  // Optimized search with debouncing
  useEffect(() => {
    if (!visible) return;

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (searchQuery.trim()) {
      searchTimeoutRef.current = setTimeout(() => {
        fetchUsers(searchQuery);
      }, 300);
    } else {
      setUsers([]);
      setLoadingUsers(false);
    }

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [searchQuery, visible, fetchUsers]);

  // Reset state when modal opens/closes
  useEffect(() => {
    if (visible) {
      setSearchQuery('');
      setUsers([]);
      setSelectedUser(null);
      setShowConfirmation(false);
      setLoadingUsers(false);
    }
  }, [visible]);

  const handleClose = useCallback(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
      searchTimeoutRef.current = null;
    }
    
    setSearchQuery('');
    setUsers([]);
    setSelectedUser(null);
    setShowConfirmation(false);
    setSharing(false);
    onClose();
  }, [onClose]);

  const confirmAndShare = useCallback(async () => {
    if (!ticketIdToShare || !selectedUser) return;
    
    setSharing(true);
    try {
      await ticketService.shareTicket(ticketIdToShare, selectedUser.id);
      showToast('success', t('shareTicket.successTitle'), 
        t('shareTicket.shareSuccessMessage', { userName: selectedUser.display_name || selectedUser.email }));
      onShareSuccess();
      handleClose();
    } catch (error: any) {
      showToast('error', t('shareTicket.errorTitle'), 
        error.message || t('shareTicket.shareErrorMessage'));
      setSharing(false);
    }
  }, [ticketIdToShare, selectedUser, onShareSuccess, handleClose, t]);

  const UserSkeleton = useCallback(() => (
    <View style={styles.skeletonUserItem}>
      <View style={styles.skeletonAvatar} />
      <View style={styles.skeletonUserInfo}>
        <View style={styles.skeletonTextLine} />
        <View style={[styles.skeletonTextLine, { width: '60%' }]} />
      </View>
    </View>
  ), [styles]);

  const renderUserItem = useCallback(({ item, index }: { item: User; index: number }) => {
    const userPhotoUrl = item.photo_url 
      ? `${API_BASE_URL.replace('/api', '')}${item.photo_url}` 
      : `https://ui-avatars.com/api/?name=${encodeURIComponent(item.display_name || item.email || '')}&background=0D8ABC&color=fff`;
    
    const isSelected = selectedUser?.id === item.id;
    
    return (
      <Animatable.View 
        animation="fadeInUp" 
        duration={300} 
        delay={index * 50}
        useNativeDriver
      >
        <TouchableOpacity 
          style={[styles.userItem, isSelected && styles.selectedUserItem]} 
          onPress={() => setSelectedUser(item)} 
          activeOpacity={0.7}
        >
          <Avatar 
            size={48} 
            rounded 
            source={{ uri: userPhotoUrl }} 
            containerStyle={styles.userAvatar} 
          />
          <View style={styles.userInfo}>
            <Text style={styles.userNameText} numberOfLines={1}>
              {item.display_name || item.email}
            </Text>
            {item.display_name && item.email && (
              <Text style={styles.userEmailText} numberOfLines={1}>
                {item.email}
              </Text>
            )}
          </View>
          {isSelected && (
            <Animatable.View animation="bounceIn" useNativeDriver>
              <Icon 
                name="check-circle" 
                type="material-community" 
                color={BootstrapColors.primary} 
                size={28} 
              />
            </Animatable.View>
          )}
        </TouchableOpacity>
      </Animatable.View>
    );
  }, [selectedUser, styles]);

  const ShareButton = React.memo(({ selectedUser, loadingUsers, currentTheme, t, setShowConfirmation }: any) => (
    <View style={styles.footer}>
      <TouchableOpacity
        style={[styles.actionButton, !selectedUser && styles.actionButtonDisabled]}
        onPress={() => setShowConfirmation(true)}
        disabled={!selectedUser || loadingUsers}
      >
        <LinearGradient
          colors={!selectedUser ? [currentTheme.disabledColor, currentTheme.disabledColor] : [BootstrapColors.primary, BootstrapColors.info]}
          style={styles.buttonGradient}
        >
          <Text style={styles.actionButtonText}>{t('shareTicket.sendButton')}</Text>
          <Icon name="arrow-right" type="material-community" size={22} color="#fff" />
        </LinearGradient>
      </TouchableOpacity>
    </View>
  ));

  const MainContent = useCallback(() => (
    <View style={styles.contentWrapper}>
      <View style={styles.searchSection}>
        <View style={styles.searchContainer}>
          <Icon
            name="search"
            type="material"
            size={24}
            color={currentTheme.textColor}
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder={t('shareTicket.searchPlaceholder')}
            placeholderTextColor={currentTheme.textColor}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
            autoCorrect={false}
            clearButtonMode="while-editing"
          />
        </View>
      </View>

      <FlatList
        data={users}
        renderItem={renderUserItem}
        keyExtractor={(item) => item.id.toString()}
        style={styles.userList}
        contentContainerStyle={[
          styles.userListContent,
          loadingUsers && styles.userListContentLoading
        ]}
        ListHeaderComponent={loadingUsers ? (
          <View>
            <UserSkeleton />
            <UserSkeleton />
            <UserSkeleton />
          </View>
        ) : null}
        ListEmptyComponent={!loadingUsers && searchQuery ? (
          <View style={styles.emptyListContent}>
            <Icon
              name="account-search-outline"
              type="material-community"
              size={60}
              color={currentTheme.textColor}
            />
            <Text style={styles.emptyListText}>
              {t('shareTicket.noUsersFound')}
            </Text>
          </View>
        ) : null}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={5}
      />
      <ShareButton
        selectedUser={selectedUser}
        loadingUsers={loadingUsers}
        currentTheme={currentTheme}
        t={t}
        setShowConfirmation={setShowConfirmation}
      />
    </View>
  ), [
    searchQuery, users, loadingUsers, selectedUser,
    renderUserItem, UserSkeleton, t, currentTheme, styles, setShowConfirmation
  ]);
  const ConfirmationContent = useCallback(() => (
    <View style={styles.contentWrapper}>
      <View style={styles.confirmationContent}>
        <Animatable.View 
          animation="pulse" 
          easing="ease-in-out" 
          iterationCount="infinite"
          useNativeDriver
        >
          <Icon 
            name="account-arrow-right-outline" 
            type="material-community" 
            size={80} 
            color={BootstrapColors.primary}
          />
        </Animatable.View>
        <Text style={styles.confirmationTitle}>
          {t('shareTicket.confirmationTitle')}
        </Text>
        {selectedUser && (
          <View style={styles.selectedUserContainer}>
            <Avatar 
              size={50} 
              rounded 
              source={{ 
                uri: selectedUser.photo_url 
                  ? `${API_BASE_URL.replace('/api', '')}${selectedUser.photo_url}` 
                  : `https://ui-avatars.com/api/?name=${encodeURIComponent(selectedUser.display_name || selectedUser.email || '')}&background=0D8ABC&color=fff` 
              }} 
            />
            <Text style={styles.confirmationRecipientText}>
              {selectedUser.display_name || selectedUser.email}
            </Text>
          </View>
        )}
        <Text style={styles.confirmationText}>
          {t('shareTicket.confirmationWarning')}
        </Text>
      </View>
      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.actionButton]} 
          onPress={confirmAndShare} 
          disabled={sharing}
        >
          <LinearGradient 
            colors={[BootstrapColors.success, '#28a745']} 
            style={styles.buttonGradient}
          >
            {sharing ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.actionButtonText}>
                {t('shareTicket.confirmShare')}
              </Text>
            )}
          </LinearGradient>
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.cancelButton} 
          onPress={() => setShowConfirmation(false)} 
          disabled={sharing}
        >
          <Text style={styles.cancelButtonText}>
            {t('shareTicket.cancel')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  ), [selectedUser, sharing, confirmAndShare, t, styles]);

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <View style={styles.modalOverlay}>
        <TouchableOpacity 
          style={StyleSheet.absoluteFill} 
          onPress={handleClose}
          activeOpacity={1}
        />
        <Animatable.View 
          animation="slideInUp" 
          duration={400}
          useNativeDriver
          style={[
            styles.modalContainer, 
            { 
              backgroundColor: currentTheme.cardBackground,
              height: isKeyboardVisible ? SCREEN_HEIGHT * 0.9 : SCREEN_HEIGHT * 0.4
            }
          ]}
        >
          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
            style={{ flex: 1 }}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 40 : 0}
          >
            <SafeAreaView style={{ flex: 1, width: '100%' }}>
              <View style={styles.header}>
                <Text style={styles.headerTitle}>
                  {showConfirmation ? t('shareTicket.confirmTitle') : t('shareTicket.modalTitle')}
                </Text>
                <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
                  <Icon name="close" type="material-community" size={20} color={currentTheme.textColor} />
                </TouchableOpacity>
              </View>
              {showConfirmation ? <ConfirmationContent /> : <MainContent />}
            </SafeAreaView>
          </KeyboardAvoidingView>
        </Animatable.View>
      </View>
    </Modal>
  );
};

const getStyles = (currentTheme: any) => StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 20,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 15,
    paddingTop: 20,
    borderBottomWidth: 1,
    borderBottomColor: currentTheme.borderColor,
    zIndex: 10,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: currentTheme.textColor,
  },
  closeButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: currentTheme.inputBackground,
  },
  contentWrapper: {
    flex: 1,
    paddingHorizontal: 20,
  },
  searchSection: {
    paddingVertical: 10,
    zIndex: 5,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: currentTheme.inputBackground,
    borderRadius: 12,
    paddingHorizontal: 15,
    height: 50,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: currentTheme.textColor,
  },
  userList: {
    flex: 1,
    marginTop: 10,
  },
  userListContent: {
    paddingBottom: 10,
  },
  userListContentLoading: {
    paddingTop: 10,
  },
  skeletonUserItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    marginBottom: 8,
    borderRadius: 12,
    backgroundColor: currentTheme.inputBackground,
  },
  skeletonAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: currentTheme.disabledColor,
  },
  skeletonUserInfo: {
    marginLeft: 15,
    flex: 1,
  },
  skeletonTextLine: {
    height: 16,
    borderRadius: 4,
    backgroundColor: currentTheme.disabledColor,
    marginBottom: 8,
  },
  emptyListContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 50,
    minHeight: 200,
  },
  emptyListText: {
    marginTop: 15,
    fontSize: 16,
    color: currentTheme.textColorSecondary,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: currentTheme.inputBackground,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  selectedUserItem: {
    backgroundColor: `${BootstrapColors.primary}15`,
    borderColor: BootstrapColors.primary,
  },
  userAvatar: {
    marginRight: 15,
  },
  userInfo: {
    flex: 1,
    marginRight: 10,
  },
  userNameText: {
    fontSize: 16,
    fontWeight: '600',
    color: currentTheme.textColor,
    marginBottom: 2,
  },
  userEmailText: {
    fontSize: 14,
    color: currentTheme.textColorSecondary,
  },
  footer: {
    paddingTop: 15,
    paddingBottom: 20,
    borderTopWidth: 1,
    borderTopColor: currentTheme.borderColor,
  },
  actionButton: {
    height: 50,
    borderRadius: 12,
    overflow: 'hidden',
  },
  actionButtonDisabled: {
    opacity: 0.6,
  },
  buttonGradient: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
    marginRight: 8,
  },
  confirmationContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  confirmationTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: currentTheme.textColor,
    textAlign: 'center',
    marginTop: 20,
    marginBottom: 10,
  },
  selectedUserContainer: {
    alignItems: 'center',
    marginVertical: 20,
    padding: 15,
    backgroundColor: currentTheme.inputBackground,
    borderRadius: 12,
    minWidth: '80%',
  },
  confirmationRecipientText: {
    marginTop: 10,
    fontSize: 18,
    fontWeight: '600',
    color: currentTheme.textColor,
    textAlign: 'center',
  },
  confirmationText: {
    fontSize: 15,
    textAlign: 'center',
    color: currentTheme.textColorSecondary,
    lineHeight: 22,
    paddingHorizontal: 20,
  },
  cancelButton: {
    marginTop: 15,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: currentTheme.inputBackground,
    borderRadius: 12,
  },
  cancelButtonText: {
    color: currentTheme.textColorSecondary,
    fontWeight: '600',
    fontSize: 16,
  },
});

export default ShareTicketModal;