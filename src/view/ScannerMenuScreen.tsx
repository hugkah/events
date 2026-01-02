import AsyncStorage from '@react-native-async-storage/async-storage';
import { Icon } from '@rneui/base';
import { CameraView, useCameraPermissions } from 'expo-camera';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Animated,
  Dimensions,
  FlatList,
  Modal, // Added Modal import
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import CircularLoadingScreen from '../component/CircularLoadingScreen'; // Import CircularLoadingScreen
import HeadTab from '../component/HeadTab';
import { darkTheme, lightTheme } from '../constant/theme';
import { ThemeContext } from '../context/ThemeContext';
import eventService from '../services/eventService';
import ticketService from '../services/ticketService'; // Import ticketService
import userService from '../services/userService';
import { showToast } from '../utils/toast'; // Import showToast

const { width } = Dimensions.get('window');

const ScannerMenuScreen = ({ route, navigation }: any) => {
  const { eventId } = route.params;
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  const { t } = useTranslation();
  
  // const [scanned, setScanned] = useState(false); // Removed
  const [activeTab, setActiveTab] = useState<'scan' | 'authorize'>('scan');
  const [permission, requestPermission] = useCameraPermissions();
  
  const [event, setEvent] = useState<any>(null);
  const [loading, setLoading] = useState(true); // Added loading state

  const [isOwner, setIsOwner] = useState(false);
  const [authorizedUsers, setAuthorizedUsers] = useState<any[]>([]);
  const [availableUsers, setAvailableUsers] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  const [fadeAnim] = useState(new Animated.Value(0));
  const [slideAnim] = useState(new Animated.Value(50));
  const [scanPulse] = useState(new Animated.Value(1));

  // New states for scan results
  const [scanResultStatus, setScanResultStatus] = useState<string | null>(null); // 'valid_entry', 'valid_exit', 'already_entered', 'already_exited', 'invalid_exit_not_entered', 'invalid', 'error'
  const [scanResultTicketDetails, setScanResultTicketDetails] = useState<any>(null);
  const [isProcessingScan, setIsProcessingScan] = useState(false); // To prevent multiple scans while one is being processed

  // New states for manual entry modal
  const [isManualEntryModalVisible, setManualEntryModalVisible] = useState(false);
  const [manualTicketId, setManualTicketId] = useState('');

  // New state for selected scan type (entry/exit)
  const [selectedScanType, setSelectedScanType] = useState<'entry' | 'exit'>('entry'); // Default to 'entry'

  // New state to control if scan type has been selected
  const [hasScanTypeBeenSelected, setHasScanTypeBeenSelected] = useState(false);

  useEffect(() => {
    requestPermission();
  }, []);

  const refreshData = async () => {
    try {
      setLoading(true);

      const fetchedEvent = await eventService.getEventById(eventId);
      const allUsers = await userService.getAllUsers();
      
      if (fetchedEvent) {
        setEvent(fetchedEvent);
        
        const userString = await AsyncStorage.getItem('user');
        const currentUser = userString ? JSON.parse(userString) : null;
        
        if (currentUser) {
          setIsOwner(fetchedEvent.organizer_id === currentUser.id);
        }

        const authUsers = allUsers.filter(user => 
          fetchedEvent.authorizedUsers?.includes(user.id)
        );
        const availUsers = allUsers.filter(user => 
          user.id !== fetchedEvent.organizer_id && !fetchedEvent.authorizedUsers?.includes(user.id)
        );
        
        setAuthorizedUsers(authUsers);
        setAvailableUsers(availUsers);

      } else {
        showToast('error', t('scanner.error'), t('scanner.eventNotFound'));
      }
    } catch (e: any) {
      showToast('error', t('scanner.error'), t('scanner.fetchEventError'));
    } finally {
      setLoading(false);
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: true })
      ]).start();
    }
  };

  useEffect(() => {
    refreshData();
  }, [eventId]);

  useEffect(() => {
    // Pulse animation for scan button
    if (activeTab === 'scan' && !isProcessingScan && !scanResultStatus) {
      const animation = Animated.loop(
        Animated.sequence([
          Animated.timing(scanPulse, { toValue: 1.05, duration: 1000, useNativeDriver: true }),
          Animated.timing(scanPulse, { toValue: 1, duration: 1000, useNativeDriver: true })
        ])
      );
      animation.start();
      return () => animation.stop();
    } else {
      scanPulse.stopAnimation(); // Stop animation if conditions are not met
      scanPulse.setValue(1); // Reset scale
    }
  }, [activeTab, isProcessingScan, scanResultStatus]);

const processScan = async (qrCode: string, scanType: 'entry' | 'exit') => {
    if (isProcessingScan) return;

    setIsProcessingScan(true);
    setScanResultStatus(null);
    setScanResultTicketDetails(null);

    try {
      const response = await ticketService.validateTicket({ qr_code: qrCode, eventId, scanType });
      
      setScanResultStatus(response.status);
      setScanResultTicketDetails(response.ticket_details);

      if (response.status.startsWith('valid')) {
        showToast('success', t(`scanner.alerts.${response.status}`), response.message);
      } else if (response.status.startsWith('already')) {
        showToast('info', t(`scanner.alerts.${response.status}`), response.message);
      } else if (response.status.startsWith('invalid')) {
        showToast('error', t(`scanner.alerts.${response.status}`), response.message);
      }
       else {
        showToast('error', t('scanner.alerts.invalidTicketTitle'), response.message);
      }
    } catch (error: any) {
  
      setScanResultStatus('error');
      setScanResultTicketDetails(null);
      showToast('error', t('scanner.alerts.errorTitle'), error.message || t('scanner.alerts.validationError'));
    } finally {
      setTimeout(() => {
        setIsProcessingScan(false);
        setScanResultStatus(null);
        setScanResultTicketDetails(null);
      }, 3000);
    }
  };

  const handleBarCodeScanned = ({ type, data }: { type: string; data: string }) => {
    processScan(data, selectedScanType); // Use the globally selected scan type
  };

  const handleManualEntrySubmit = () => {
    if (manualTicketId) {
      processScan(manualTicketId, selectedScanType);
      setManualEntryModalVisible(false);
      setManualTicketId('');
    }
  };
  
    const handleAuthorize = async (userToAuthorize) => {
  
      try {
  
        await eventService.authorizeUser(eventId, userToAuthorize.id);
  
        showToast('success', t('scanner.alerts.successTitle'), t('scanner.alerts.authorizedUserMessage', { userName: userToAuthorize.display_name }));
  
      } catch (err: any) {
  
        showToast('error', t('scanner.alerts.errorTitle'), err.response?.data?.message || err.message || t('scanner.alerts.authorizationError'));
  
      } finally {
  
        refreshData(); // Re-fetch data to ensure UI is in sync
  
      }
  
    };

    const handleRemoveAuthorization = async (userToRemove) => {

      try {

        await eventService.deauthorizeUser(eventId, userToRemove.id);

        showToast('success', t('scanner.alerts.successTitle'), t('scanner.alerts.unauthorizedUserMessage', { userName: userToRemove.display_name }));

      } catch (err: any) {

        showToast('error', t('scanner.alerts.errorTitle'), t('scanner.alerts.deauthorizationError'));

      } finally {

        refreshData(); // Re-fetch data to ensure UI is in sync

      }

    };

  const renderScanView = () => {
    if (!permission?.granted) {
      return (
        <Animated.View style={[styles.tabContent, { backgroundColor: currentTheme.backgroundColor, justifyContent: 'center', alignItems: 'center', opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <View style={styles.permissionContainer}>
            <Icon name="camera" type="material" size={80} color={currentTheme.BootstrapColors.primary} style={{ marginBottom: 20 }}/>
            <Text style={[styles.cameraText, { color: currentTheme.textColor, marginBottom: 20 }]}>{t('scanner.cameraPermissionRequiredMessage')}</Text>
            <TouchableOpacity style={[styles.permissionButton, { backgroundColor: currentTheme.BootstrapColors.primary }]} onPress={requestPermission} activeOpacity={0.8}>
              <Icon name="lock-open" type="material" size={20} color="#fff" />
              <Text style={styles.permissionButtonText}>{t('scanner.grantPermissionButton')}</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      );
    }

    return (
      <View style={[styles.tabContent, { backgroundColor: currentTheme.backgroundColor }]}>
        <CameraView onBarcodeScanned={isProcessingScan ? undefined : handleBarCodeScanned} style={StyleSheet.absoluteFillObject} facing={'back'}/>
        <View style={[styles.scannerOverlay, scanResultStatus && styles[`${scanResultStatus}Overlay`]]}>
          <View style={[styles.scannerFrame, scanResultStatus && styles[`${scanResultStatus}Frame`]]}>
            <View style={[styles.corner, styles.topLeft, { borderColor: currentTheme.BootstrapColors.primary, ...(scanResultStatus && styles[`${scanResultStatus}Corner`]) }]} />
            <View style={[styles.corner, styles.topRight, { borderColor: currentTheme.BootstrapColors.primary, ...(scanResultStatus && styles[`${scanResultStatus}Corner`]) }]} />
            <View style={[styles.corner, styles.bottomLeft, { borderColor: currentTheme.BootstrapColors.primary, ...(scanResultStatus && styles[`${scanResultStatus}Corner`]) }]} />
            <View style={[styles.corner, styles.bottomRight, { borderColor: currentTheme.BootstrapColors.primary, ...(scanResultStatus && styles[`${scanResultStatus}Corner`]) }]} />
          </View>
          
          {scanResultStatus && (
            <Animated.View style={[styles.resultContainer, { opacity: fadeAnim }]}>
              {['valid_entry', 'valid_exit'].includes(scanResultStatus) && <Icon name="check-circle" type="material" size={80} color="green" />}
              {['already_entered', 'already_exited', 'invalid_exit_not_entered'].includes(scanResultStatus) && <Icon name="information" type="material" size={80} color="orange" />}
              {['invalid', 'error'].includes(scanResultStatus) && <Icon name="close" type="material" size={80} color="red" />}
              <Text style={styles.resultText}>{t(`scanner.alerts.${scanResultStatus}`)}</Text>
              {scanResultTicketDetails && (
                <View style={styles.ticketDetailsContainer}>
                  <Text style={styles.ticketDetailsText}>{t('scanner.ticketDetails.event')}: {scanResultTicketDetails.eventTitle}</Text>
                  <Text style={styles.ticketDetailsText}>{t('scanner.ticketDetails.category')}: {scanResultTicketDetails.categoryName}</Text>
                  <Text style={styles.ticketDetailsText}>{t('scanner.ticketDetails.scanStatus')}: {t(`scanner.alerts.${scanResultTicketDetails.currentStatus}`)}</Text>
                </View>
              )}
            </Animated.View>
          )}

          {!scanResultStatus && <Text style={styles.scannerText}>{t('scanner.qrCodePositioningInstruction')}</Text>}

        </View>

        <Animated.View style={{ transform: [{ scale: scanPulse }] }}>
          <TouchableOpacity style={[styles.manualButton, { backgroundColor: currentTheme.BootstrapColors.secondary }]} onPress={() => setManualEntryModalVisible(true)} activeOpacity={0.9}>
            <Icon name="keyboard" type="material" size={22} color="#fff" />
            <Text style={styles.manualButtonText}>{t('scanner.manualEntryButton')}</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    );
  };

  const renderAuthorizeView = () => {
    const filteredUsers = availableUsers.filter(user =>
      (user.display_name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (user.email || '').toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
      <Animated.View style={[styles.tabContent, { backgroundColor: currentTheme.backgroundColor, padding: 15, opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
        <View style={styles.authorizedSection}>
          <View style={styles.sectionHeader}>
            <Icon name="verified-user" type="material" size={24} color={currentTheme.BootstrapColors.primary} />
            <Text style={[styles.authorizedUsersTitle, { color: currentTheme.textColor }]}>{t('scanner.authorizedUsersTitle')} ({authorizedUsers.length})</Text>
          </View>
          {authorizedUsers.length > 0 ? (
            <FlatList data={authorizedUsers} keyExtractor={(item) => item.id} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.authorizedList}
              renderItem={({ item }) => (
                <Animated.View style={[styles.authorizedUserItem, { backgroundColor: currentTheme.BootstrapColors.light }]}>
                  <View style={[styles.avatarCircle, { backgroundColor: currentTheme.BootstrapColors.primary }]}><Text style={styles.avatarText}>{item.display_name.charAt(0).toUpperCase()}</Text></View>
                  <Text style={[styles.authorizedUserName, { color: currentTheme.textColor }]} numberOfLines={1}>{item.display_name}</Text>
                  <TouchableOpacity style={[styles.removeButton, { backgroundColor: currentTheme.BootstrapColors.danger }]} onPress={() => handleRemoveAuthorization(item)} activeOpacity={0.8}><Icon name="close" type="material" size={16} color="#fff" /></TouchableOpacity>
                </Animated.View>
              )}
            />
          ) : (
            <View style={styles.emptyState}><Icon name="group-off" type="material" size={48} color={currentTheme.BootstrapColors.secondary} /><Text style={[styles.emptyText, { color: currentTheme.BootstrapColors.secondary }]}>{t('scanner.noAuthorizedUsers')}</Text></View>
          )}
        </View>
        <View style={styles.searchSection}>
          <View style={styles.sectionHeader}>
            <Icon name="person-add" type="material" size={24} color={currentTheme.BootstrapColors.primary} /><Text style={[styles.authorizedUsersTitle, { color: currentTheme.textColor }]}>{t('scanner.addUsersTitle')}</Text>
            <TouchableOpacity onPress={refreshData} style={styles.refreshButton}>
              <Icon name="refresh" type="material" size={24} color={currentTheme.BootstrapColors.primary} />
            </TouchableOpacity>
          </View>
          <View style={[styles.searchContainer, { backgroundColor: currentTheme.BootstrapColors.light }]}>
            <Icon name="search" type="material" size={22} color={currentTheme.BootstrapColors.secondary} />
            <TextInput style={[styles.searchBar, { color: currentTheme.textColor }]} placeholder={t('scanner.searchUserPlaceholder')} placeholderTextColor={currentTheme.BootstrapColors.secondary} value={searchQuery} onChangeText={setSearchQuery} />
            {searchQuery.length > 0 && <TouchableOpacity onPress={() => setSearchQuery('')}><Icon name="close" type="material" size={22} color={currentTheme.BootstrapColors.secondary} /></TouchableOpacity>}
          </View>
          <FlatList data={filteredUsers} keyExtractor={item => item.id} contentContainerStyle={styles.usersList}
            renderItem={({ item }) => (
              <Animated.View style={[styles.userItem, { backgroundColor: currentTheme.backgroundColor, borderColor: currentTheme.BootstrapColors.light }]}>
                <View style={[styles.avatarCircleLarge, { backgroundColor: currentTheme.BootstrapColors.primary }]}><Text style={styles.avatarTextLarge}>{item.display_name.charAt(0).toUpperCase()}</Text></View>
                <View style={styles.userInfo}><Text style={[styles.userName, { color: currentTheme.textColor }]}>{item.display_name}</Text><Text style={[styles.userEmail, { color: currentTheme.BootstrapColors.secondary }]} numberOfLines={1}>{item.email}</Text></View>
                <TouchableOpacity onPress={() => handleAuthorize(item)} style={[styles.authorizeButton, { backgroundColor: currentTheme.BootstrapColors.primary }]} activeOpacity={0.8}><Icon name="add" type="material" size={18} color="#fff" /><Text style={styles.authorizeButtonText}>{t('scanner.authorizeButton')}</Text></TouchableOpacity>
              </Animated.View>
            )}
            ListEmptyComponent={<View style={styles.emptyState}><Icon name="search-off" type="material" size={48} color={currentTheme.BootstrapColors.secondary} /><Text style={[styles.emptyText, { color: currentTheme.BootstrapColors.secondary }]}>{t('scanner.noUserFound')}</Text></View>}
          />
        </View>
      </Animated.View>
    );
  };
  
    return (
  
      <View style={[styles.container, { backgroundColor: currentTheme.backgroundColor }]}>
  
        <HeadTab title={t('scanner.headerTitle')} showBackButton={true} onBackPress={() => navigation.goBack()} open={() => {}} showSearch={false} />
  
        {loading ? (
  
          <CircularLoadingScreen />
  
        ) : (
  
          !hasScanTypeBeenSelected ? (
  
            <View style={[styles.scanTypeSelectionContainer, { backgroundColor: currentTheme.backgroundColor }]}>
  
              <Text style={[styles.scanTypeSelectionTitle, { color: currentTheme.textColor }]}>
  
                {t('scanner.selectScanType')}
  
              </Text>
  
              <TouchableOpacity
  
                style={[styles.fullWidthButton, { backgroundColor: currentTheme.BootstrapColors.primary }]}
  
                onPress={() => {
  
                  setSelectedScanType('entry');
  
                  setHasScanTypeBeenSelected(true);
  
                }}
  
              >
  
                <Icon name="login" type="material" size={24} color="#fff" />
  
                <Text style={styles.fullWidthButtonText}>{t('scanner.scanTypeEntry')}</Text>
  
              </TouchableOpacity>
  
              <TouchableOpacity
  
                style={[styles.fullWidthButton, { backgroundColor: currentTheme.BootstrapColors.danger, marginTop: 20 }]}
  
                onPress={() => {
  
                  setSelectedScanType('exit');
  
                  setHasScanTypeBeenSelected(true);
  
                }}
  
              >
  
                <Icon name="logout" type="material" size={24} color="#fff" />
  
                <Text style={styles.fullWidthButtonText}>{t('scanner.scanTypeExit')}</Text>
  
              </TouchableOpacity>
  
            </View>
  
          ) : (
  
            <>
  
              <View style={[styles.tabContainer, { backgroundColor: currentTheme.BootstrapColors.light }]}>
  
                <TouchableOpacity style={[styles.tab, activeTab === 'scan' && [styles.activeTab, { backgroundColor: currentTheme.BootstrapColors.primary }]]} onPress={() => setActiveTab('scan')}>
  
                  <Icon name="qr-code-scanner" type="material" size={20} color={activeTab === 'scan' ? '#fff' : currentTheme.BootstrapColors.primary} />
  
                  <Text style={[styles.tabText, { color: activeTab === 'scan' ? '#fff' : currentTheme.BootstrapColors.primary }]}>{t('scanner.scanTab')}</Text>
  
                </TouchableOpacity>
  
                {isOwner && (
  
                  <TouchableOpacity style={[styles.tab, activeTab === 'authorize' && [styles.activeTab, { backgroundColor: currentTheme.BootstrapColors.primary }]]} onPress={() => setActiveTab('authorize')}>
  
                    <Icon name="admin-panel-settings" type="material" size={20} color={activeTab === 'authorize' ? '#fff' : currentTheme.BootstrapColors.primary} />
  
                    <Text style={[styles.tabText, { color: activeTab === 'authorize' ? '#fff' : currentTheme.BootstrapColors.primary }]}>{t('scanner.authorizationsTab')}</Text>
  
                  </TouchableOpacity>
  
                )}
  
              </View>
  
              <View style={styles.content}>
  
                {activeTab === 'scan' ? renderScanView() : renderAuthorizeView()}
  
              </View>
  
  
  
              {/* Manual Entry Modal */}
  
              <Modal
  
                animationType="slide"
  
                transparent={true}
  
                visible={isManualEntryModalVisible}
  
                onRequestClose={() => setManualEntryModalVisible(false)}
  
              >
  
                <View style={styles.modalOverlay}>
  
                  <View style={[styles.modalContent, { backgroundColor: currentTheme.backgroundColor }]}>
  
                    <Text style={[styles.modalTitle, { color: currentTheme.textColor }]}>{t('scanner.manualEntryTitle')}</Text>
  
                    <Text style={[styles.modalMessage, { color: currentTheme.textColor }]}>{t('scanner.manualEntryMessage')}</Text>
  
                    <TextInput
  
                      style={[styles.modalInput, { borderColor: currentTheme.BootstrapColors.secondary, color: currentTheme.textColor }]}
  
                      placeholder={t('scanner.ticketIdPlaceholder')}
  
                      placeholderTextColor={currentTheme.BootstrapColors.secondary}
  
                      value={manualTicketId}
  
                      onChangeText={setManualTicketId}
  
                      keyboardType="default"
  
                    />
  
                    <View style={styles.modalActions}>
  
                      <TouchableOpacity
  
                        style={[styles.modalButton, { backgroundColor: currentTheme.BootstrapColors.secondary }]}
  
                        onPress={() => {
  
                          setManualEntryModalVisible(false);
  
                          setManualTicketId('');
  
                        }}
  
                      >
  
                        <Text style={styles.modalButtonText}>{t('settings.alerts.cancelButton')}</Text>
  
                      </TouchableOpacity>
  
                      <TouchableOpacity
  
                        style={[styles.modalButton, { backgroundColor: currentTheme.BootstrapColors.primary }]}
  
                        onPress={handleManualEntrySubmit}
  
                      >
  
                        <Text style={styles.modalButtonText}>{t('eventForm.alerts.confirmButton')}</Text>
  
                      </TouchableOpacity>
  
                    </View>
  
                  </View>
  
                </View>
  
              </Modal>
  
            </>
  
          )
  
        )}
  
      </View>
  
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    permissionContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        padding: 30,
    },
    permissionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 15,
        paddingHorizontal: 30,
        borderRadius: 12,
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
    },
    permissionButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
        marginLeft: 10,
    },
    cameraText: {
        fontSize: 16,
        fontWeight: '600',
        textAlign: 'center',
        lineHeight: 24,
    },
    tabContainer: {
        flexDirection: 'row',
        marginRight: 30,
        marginLeft: 30,
        marginTop: 5,
        marginBottom: 15,
        borderRadius: 50,
        
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.20,
        shadowRadius: 4,
    },
    tab: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        paddingHorizontal: 0,
        borderRadius: 15,
        marginHorizontal: 15,
    },
    activeTab: {
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
    },
    tabText: {
        marginLeft: 8,
        fontSize: 15,
        fontWeight: '700',
    },
    content: {
        flex: 1,
    },
    tabContent: {
        flex: 1,
        position: 'relative',
    },
    scannerOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.4)',
    },
    scannerFrame: {
        width: 250,
        height: 250,
        position: 'relative',
    },
    corner: {
        position: 'absolute',
        width: 40,
        height: 40,
        borderWidth: 4,
    },
    topLeft: {
        top: 0,
        left: 0,
        borderRightWidth: 0,
        borderBottomWidth: 0,
        borderTopLeftRadius: 8,
    },
    topRight: {
        top: 0,
        right: 0,
        borderLeftWidth: 0,
        borderBottomWidth: 0,
        borderTopRightRadius: 8,
    },
    bottomLeft: {
        bottom: 0,
        left: 0,
        borderRightWidth: 0,
        borderTopWidth: 0,
        borderBottomLeftRadius: 8,
    },
    bottomRight: {
        bottom: 0,
        right: 0,
        borderLeftWidth: 0,
        borderTopWidth: 0,
        borderBottomRightRadius: 8,
    },
    scannerText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
        marginTop: 30,
        textAlign: 'center',
        textShadowColor: 'rgba(0, 0, 0, 0.75)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 3,
    },
    manualButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'absolute',
        bottom: 120,
        left: 30,
        right: 30,
        paddingVertical: 16,
        paddingHorizontal: 24,
        borderRadius: 15,
        elevation: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
    },
    manualButtonText: {
        color: '#fff',
        fontSize: 17,
        fontWeight: '700',
        marginLeft: 10,
    },
    scanAgainButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'absolute',
        bottom: 50,
        left: 30,
        right: 30,
        paddingVertical: 16,
        paddingHorizontal: 24,
        borderRadius: 15,
        elevation: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
    },
    scanAgainText: {
        color: '#fff',
        fontSize: 17,
        fontWeight: '700',
        marginLeft: 10,
    },
    authorizedSection: {
        marginBottom: 20,
    },
    searchSection: {
        flex: 1,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 15,
        gap: 10,
    },
    authorizedUsersTitle: {
        fontSize: 18,
        fontWeight: '700',
    },
    authorizedList: {
        paddingVertical: 10,
    },
    authorizedUserItem: {
        alignItems: 'center',
        padding: 12,
        marginRight: 12,
        borderRadius: 15,
        minWidth: 100,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
    },
    avatarCircle: {
        width: 50,
        height: 50,
        borderRadius: 25,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
        elevation: 2,
    },
    avatarText: {
        color: '#fff',
        fontSize: 20,
        fontWeight: '700',
    },
    avatarCircleLarge: {
        width: 50,
        height: 50,
        borderRadius: 25,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 2,
    },
    avatarTextLarge: {
        color: '#fff',
        fontSize: 20,
        fontWeight: '700',
    },
    authorizedUserName: {
        fontSize: 13,
        fontWeight: '600',
        textAlign: 'center',
        marginBottom: 8,
    },
    removeButton: {
        width: 30,
        height: 30,
        borderRadius: 15,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 2,
    },
    removeButtonText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '600',
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 15,
        paddingVertical: 12,
        borderRadius: 12,
        marginBottom: 15,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
    },
    searchBar: {
        flex: 1,
        fontSize: 16,
        marginLeft: 10,
        padding: 0,
    },
    usersList: {
        paddingBottom: 20,
    },
    userItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 15,
        marginBottom: 12,
        borderRadius: 15,
        borderWidth: 1.5,
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    userInfo: {
        flex: 1,
        marginLeft: 15,
        marginRight: 12,
    },
    userName: {
        fontSize: 16,
        fontWeight: '700',
        marginBottom: 4,
    },
    userEmail: {
        fontSize: 13,
        fontWeight: '500',
    },
    authorizeButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        paddingHorizontal: 18,
        borderRadius: 10,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.2,
        shadowRadius: 2,
    },
    authorizeButtonText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '700',
        marginLeft: 5,
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 40,
    },
    emptyText: {
        fontSize: 15,
        fontWeight: '600',
        marginTop: 12,
        textAlign: 'center',
    },
    // Styles for scan results
    resultContainer: {
        position: 'absolute',
        top: '30%',
        alignSelf: 'center',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        backgroundColor: 'rgba(0,0,0,0.7)',
        borderRadius: 20,
        width: '80%',
    },
    resultText: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#fff',
        marginTop: 15,
        textAlign: 'center',
    },
    ticketDetailsContainer: {
        marginTop: 15,
        alignItems: 'center',
    },
    ticketDetailsText: {
        fontSize: 14,
        color: '#eee',
        marginBottom: 5,
    },
    validOverlay: { backgroundColor: 'rgba(0,200,0,0.4)' },
    invalidOverlay: { backgroundColor: 'rgba(200,0,0,0.4)' },
    already_scannedOverlay: { backgroundColor: 'rgba(255,165,0,0.4)' },
    errorOverlay: { backgroundColor: 'rgba(200,0,0,0.4)' },

    validFrame: { borderColor: 'green' },
    invalidFrame: { borderColor: 'red' },
    already_scannedFrame: { borderColor: 'orange' },
    errorFrame: { borderColor: 'red' },

    validCorner: { borderColor: 'green' },
    invalidCorner: { borderColor: 'red' },
    already_scannedCorner: { borderColor: 'orange' },
    errorCorner: { borderColor: 'red' },

    // Modal Styles
    modalOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
    },
    modalContent: {
        width: '85%',
        borderRadius: 20,
        padding: 25,
        alignItems: 'center',
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
    },
    modalTitle: {
        fontSize: 22,
        fontWeight: '700',
        marginBottom: 15,
        textAlign: 'center',
    },
    modalMessage: {
        fontSize: 16,
        marginBottom: 20,
        textAlign: 'center',
        lineHeight: 24,
    },
    modalInput: {
        width: '100%',
        borderWidth: 1,
        borderRadius: 10,
        padding: 15,
        fontSize: 16,
        marginBottom: 20,
    },
    scanTypeSelection: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        width: '100%',
        marginBottom: 25,
    },
    scanTypeButton: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 10,
        marginHorizontal: 5,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'transparent',
    },
    scanTypeButtonText: {
        fontSize: 16,
        fontWeight: '600',
    },
    modalActions: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        width: '100%',
    },
    modalButton: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 12,
        marginHorizontal: 5,
        alignItems: 'center',
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 3,
    },
    modalButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
    },



    // Styles for initial scan type selection screen
    scanTypeSelectionContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    scanTypeSelectionTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 40,
        textAlign: 'center',
    },
    fullWidthButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        paddingVertical: 18,
        borderRadius: 15,
        elevation: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
    },
    refreshButton: {
      marginLeft: 'auto', // Push to the right
      padding: 5,
    },
    fullWidthButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '700',
        marginLeft: 15,
    },
});

export default ScannerMenuScreen;