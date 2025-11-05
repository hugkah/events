import { Icon } from '@rneui/base';
import { CameraView, useCameraPermissions } from 'expo-camera';
import React, { useContext, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import HeadTab from '../component/HeadTab';
import { darkTheme, lightTheme } from '../constant/theme';
import { ThemeContext } from '../context/ThemeContext';
import { eventsData, usersData } from '../constant/constant';

const ScannerMenuScreen = ({ route, navigation }: any) => {
  const { eventId } = route.params;
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  const [scanned, setScanned] = useState(false);
  const [activeTab, setActiveTab] = useState<'scan' | 'authorize'>('scan');
  const [permission, requestPermission] = useCameraPermissions();
  
  const [event, setEvent] = useState(eventsData.find(e => e.id === eventId));
  const [isOwner, setIsOwner] = useState(event?.userId === 'user-1');
  
  const [authorizedUsers, setAuthorizedUsers] = useState(
    usersData.filter(user => event?.authorizedUsers?.includes(user.id))
  );
  const [availableUsers, setAvailableUsers] = useState(
    usersData.filter(user => user.id !== event?.userId && !event?.authorizedUsers?.includes(user.id))
  );
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!permission) {
      requestPermission();
    }
  }, [permission]);

  const handleBarCodeScanned = ({ type, data }: { type: string; data: string }) => {
    setScanned(true);
    Alert.alert('Ticket Scanné (Simulation)', `Type: ${type}\nDonnées: ${data}`);
  };

  const handleManualEntry = () => {
    Alert.prompt(
      'Entrée manuelle',
      'Entrez l\'ID du ticket:',
      (ticketId) => {
        if (ticketId) {
          handleBarCodeScanned({ type: 'manual', data: ticketId });
        }
      }
    );
  };

  const handleAuthorize = (userToAuthorize: typeof usersData[0]) => {
    setAuthorizedUsers([...authorizedUsers, userToAuthorize]);
    setAvailableUsers(availableUsers.filter(user => user.id !== userToAuthorize.id));
    Alert.alert('Succès', `${userToAuthorize.name} a été autorisé (simulation).`);
  };

  const handleRemoveAuthorization = (userToRemove: typeof usersData[0]) => {
    setAuthorizedUsers(authorizedUsers.filter(user => user.id !== userToRemove.id));
    setAvailableUsers([...availableUsers, userToRemove]);
    Alert.alert('Succès', `${userToRemove.name} n\'est plus autorisé (simulation).`);
  };

  const renderScanView = () => {
    if (!permission?.granted) {
      return (
        <View style={[styles.tabContent, { backgroundColor: currentTheme.backgroundColor, justifyContent: 'center', alignItems: 'center' }]}>
          <Text style={[styles.cameraText, { color: currentTheme.textColor, marginBottom: 10 }]}>
            Nous avons besoin de votre permission pour afficher la caméra.
          </Text>
          <TouchableOpacity 
            style={[styles.manualButton, { backgroundColor: currentTheme.BootstrapColors.primary }]} // Corrected from currentTheme.BootstrapColors.primary
            onPress={requestPermission}
          >
            <Text style={styles.manualButtonText}>Accorder la permission</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={[styles.tabContent, { backgroundColor: currentTheme.backgroundColor }]}>
        <CameraView
          onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
          style={StyleSheet.absoluteFillObject}
          facing={'back'}
        />
        <TouchableOpacity 
          style={[styles.manualButton, { backgroundColor: currentTheme.BootstrapColors.primary }]} // Corrected from currentTheme.BootstrapColors.primary
          onPress={handleManualEntry}
        >
          <Icon name="keyboard" type="material" size={20} color="#fff" />
          <Text style={styles.manualButtonText}>Entrée manuelle</Text>
        </TouchableOpacity>
        {scanned && (
          <TouchableOpacity 
            style={[styles.scanAgainButton, { backgroundColor: currentTheme.BootstrapColors.secondary }]} // Corrected from currentTheme.BootstrapColors.secondary
            onPress={() => setScanned(false)}
          >
            <Text style={styles.scanAgainText}>Scanner à nouveau</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  const renderAuthorizeView = () => {
    const filteredUsers = availableUsers.filter(user =>
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
      <View style={[styles.tabContent, { backgroundColor: currentTheme.backgroundColor, padding: 15 }]}>
        <Text style={[styles.authorizedUsersTitle, { color: currentTheme.textColor }]}>Utilisateurs Autorisés</Text>
        <FlatList
          data={authorizedUsers}
          keyExtractor={(item) => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          renderItem={({ item }) => (
            <View style={[styles.authorizedUserItem, { backgroundColor: currentTheme.BootstrapColors.light }]}>
              <Text style={[styles.authorizedUserName, { color: currentTheme.textColor }]}>{item.name}</Text>
              <TouchableOpacity 
                style={[styles.removeButton, { backgroundColor: currentTheme.BootstrapColors.danger }]} // Corrected from currentTheme.BootstrapColors.danger
                onPress={() => handleRemoveAuthorization(item)}
              >
                <Text style={styles.removeButtonText}>Retirer</Text>
              </TouchableOpacity>
            </View>
          )}
        />

        <TextInput
          style={[styles.searchBar, { color: currentTheme.textColor, backgroundColor: currentTheme.BootstrapColors.light, borderColor: currentTheme.BootstrapColors.secondary }]} // Corrected from currentTheme.BootstrapColors.secondary
          placeholder="Rechercher un utilisateur..."
          placeholderTextColor={currentTheme.BootstrapColors.secondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />

        <FlatList
          data={filteredUsers}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <View style={[styles.userItem, { backgroundColor: currentTheme.backgroundColor, borderColor: currentTheme.BootstrapColors.light }]}>
              <View style={styles.userInfo}>
                <Text style={[styles.userName, { color: currentTheme.textColor }]}>{item.name}</Text>
                <Text style={[styles.userEmail, { color: currentTheme.BootstrapColors.secondary }]}>{item.email}</Text>
              </View>
              <TouchableOpacity 
                onPress={() => handleAuthorize(item)}
                style={[styles.authorizeButton, { backgroundColor: currentTheme.BootstrapColors.primary }]} // Corrected from currentTheme.BootstrapColors.primary
              >
                <Text style={styles.authorizeButtonText}>Autoriser</Text>
              </TouchableOpacity>
            </View>
          )}
          ListEmptyComponent={<Text style={{color: currentTheme.textColor, textAlign: 'center', marginTop: 20}}>Aucun utilisateur à autoriser.</Text>}
        />
      </View>
    );
  };

  if (!event) {
    return (
      <View style={[styles.container, { backgroundColor: currentTheme.backgroundColor, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: currentTheme.textColor }}>Aucun événement sélectionné.</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: currentTheme.backgroundColor }]}>
      <HeadTab
        title="Scanner d'événement"
        showBackButton={true}
        onBackPress={() => navigation.goBack()}
        open={() => {}}
        showSearch={false}
      />
      <View style={[styles.tabContainer, { backgroundColor: currentTheme.BootstrapColors.light }]}>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'scan' && [styles.activeTab, { backgroundColor: currentTheme.BootstrapColors.primary }]]}
          onPress={() => setActiveTab('scan')}
        >
          <Icon name="qr-code-scanner" type="material" size={20} color={activeTab === 'scan' ? '#fff' : currentTheme.BootstrapColors.primary} />
          <Text style={[styles.tabText, { color: activeTab === 'scan' ? '#fff' : currentTheme.BootstrapColors.primary }]}>Scanner</Text>
        </TouchableOpacity>
        
        {isOwner && (
          <TouchableOpacity 
            style={[styles.tab, activeTab === 'authorize' && [styles.activeTab, { backgroundColor: currentTheme.BootstrapColors.primary }]]}
            onPress={() => setActiveTab('authorize')}
          >
            <Icon name="admin-panel-settings" type="material" size={20} color={activeTab === 'authorize' ? '#fff' : currentTheme.BootstrapColors.primary} />
            <Text style={[styles.tabText, { color: activeTab === 'authorize' ? '#fff' : currentTheme.BootstrapColors.primary }]}>Autorisations</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.content}>
        {activeTab === 'scan' ? renderScanView() : renderAuthorizeView()}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    cameraText: {
        fontSize: 16,
        fontWeight: '600',
        textAlign: 'center',
    },
    tabContainer: {
        flexDirection: 'row',
        margin: 15,
        borderRadius: 12,
        padding: 5,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
    },
    tab: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        paddingHorizontal: 10,
        borderRadius: 8,
        marginHorizontal: 2,
    },
    activeTab: {
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 3,
    },
    tabText: {
        marginLeft: 8,
        fontSize: 14,
        fontWeight: '600',
    },
    content: {
        flex: 1,
    },
    tabContent: {
        flex: 1,
        position: 'relative',
    },
    manualButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'absolute',
        bottom: 100,
        left: 20,
        right: 20,
        paddingVertical: 15,
        paddingHorizontal: 20,
        borderRadius: 10,
        elevation: 3,
    },
    manualButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
        marginLeft: 8,
    },
    scanAgainButton: {
        position: 'absolute',
        bottom: 40,
        left: 20,
        right: 20,
        paddingVertical: 15,
        paddingHorizontal: 20,
        borderRadius: 10,
        alignItems: 'center',
        elevation: 3,
    },
    scanAgainText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    authorizedUsersTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 10,
    },
    authorizedUserItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 10,
        marginRight: 10,
        borderRadius: 8,
        borderWidth: 1,
    },
    authorizedUserName: {
        fontSize: 14,
        fontWeight: 'bold',
        marginRight: 10,
    },
    removeButton: {
        paddingVertical: 8,
        paddingHorizontal: 15,
        borderRadius: 8,
    },
    removeButtonText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '600',
    },
    searchBar: {
        marginVertical: 15,
        padding: 10,
        borderRadius: 8,
        borderWidth: 1,
    },
    userItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        marginBottom: 12,
        borderRadius: 10,
        borderWidth: 1,
        elevation: 2,
    },
    userInfo: {
        flex: 1,
        marginRight: 12,
    },
    userName: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    userEmail: {
        fontSize: 14,
    },
    authorizeButton: {
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 8,
    },
    authorizeButtonText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '600',
    },
});

export default ScannerMenuScreen;