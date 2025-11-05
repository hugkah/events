import { Icon } from '@rneui/base';
import React, { useContext, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { darkTheme, lightTheme } from '../constant/theme';
import { ThemeContext } from '../context/ThemeContext';
import { auth, db, firestore } from '../utils/mockFirebase';

const AuthorizeUserScreen = ({ route, navigation }: any) => {
  const { eventId } = route.params;
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  const BootstrapColors = currentTheme.BootstrapColors;

  const [searchQuery, setSearchQuery] = useState('');
  const [users, setUsers] = useState<any[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // COULEURS BASÉES SUR VOTRE THÈME
  const colors = {
    // Arrière-plan principal
    background: currentTheme.backgroundColor,
    
    // En-tête
    header: {
      background: currentTheme.headerColor,
      text: currentTheme.headerTextColor,
      icon: currentTheme.headerTextColor
    },
    
    // Barre de recherche
    search: {
      background: theme === 'light' ? BootstrapColors.light : '#343a40',
      border: theme === 'light' ? BootstrapColors.secondary : BootstrapColors.black,
      text: currentTheme.textColor,
      placeholder: theme === 'light' ? BootstrapColors.secondary : BootstrapColors.light,
      icon: theme === 'light' ? BootstrapColors.secondary : BootstrapColors.light
    },
    
    // Cartes utilisateur
    card: {
      background: theme === 'light' ? BootstrapColors.light : '#2d3748',
      border: theme === 'light' ? BootstrapColors.light : BootstrapColors.black,
      shadow: '#212529'
    },
    
    // Texte
    text: {
      primary: currentTheme.textColor,
      secondary: theme === 'light' ? BootstrapColors.secondary : BootstrapColors.light,
      button: BootstrapColors.light
    },
    
    // Boutons
    button: {
      primary: BootstrapColors.primary,
      success: BootstrapColors.success
    },
    
    // États
    state: {
      loading: currentTheme.textColor,
      empty: theme === 'light' ? BootstrapColors.secondary : BootstrapColors.light
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        const eventRef = db.collection('events').doc(eventId);
        const eventDoc = await eventRef.get();
        const eventData = eventDoc.data();
        const creatorId = eventData?.userId || null;
        const authorizedUserIds = eventData?.authorizedUsers || [];

        const usersRef = db.collection('users');
        const snapshot = await usersRef.get();
        let fetchedUsers = snapshot.docs.map(doc => {
          const data = doc.data();
          const fullName = `${data.firstName || ''} ${data.lastName || ''}`.trim();
          return { 
            id: doc.id, 
            name: fullName || 'Utilisateur sans nom',
            email: data.email || '',
            ...data 
          };
        });

        const currentUserId = auth.currentUser?.uid;
        
        fetchedUsers = fetchedUsers.filter(user => {
          return user.id !== currentUserId && 
                 user.id !== creatorId &&
                 !authorizedUserIds.includes(user.id);
        });

        setUsers(fetchedUsers);
        setFilteredUsers(fetchedUsers);
      } catch (error) {
        console.error("Error fetching data: ", error);
        Alert.alert('Erreur', 'Impossible de charger les utilisateurs.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [eventId]);

  useEffect(() => {
    const lowercasedQuery = searchQuery.toLowerCase();
    const filtered = users.filter(user => 
      user.name.toLowerCase().includes(lowercasedQuery) ||
      (user.email && user.email.toLowerCase().includes(lowercasedQuery))
    );
    setFilteredUsers(filtered);
  }, [searchQuery, users]);

  const handleAuthorize = async (userId: string, userName: string) => {
    Alert.alert(
      'Autoriser l\'utilisateur',
      `Êtes-vous sûr de vouloir autoriser ${userName} ?`,
      [
        {
          text: 'Annuler',
          style: 'cancel'
        },
        {
          text: 'Autoriser',
          style: 'default',
          onPress: async () => {
            try {
              const eventRef = db.collection('events').doc(eventId);
              await eventRef.update({
                authorizedUsers: firestore.FieldValue.arrayUnion(userId)
              });
              Alert.alert('Succès', 'Utilisateur autorisé avec succès.');
            } catch (error) {
              console.error("Error authorizing user: ", error);
              Alert.alert('Erreur', 'Impossible d\'autoriser cet utilisateur.');
            }
          }
        }
      ]
    );
  };

  const renderUserItem = ({ item }: { item: any }) => (
    <View style={[
      styles.userItem, 
      { 
        backgroundColor: colors.card.background,
        borderColor: colors.card.border,
        shadowColor: colors.card.shadow
      }
    ]}>
      <View style={styles.userInfo}>
        <Text style={[styles.userName, { color: colors.text.primary }]}>
          {item.name}
        </Text>
        {item.email && (
          <Text style={[styles.userEmail, { color: colors.text.secondary }]}>
            {item.email}
          </Text>
        )}
      </View>
      <TouchableOpacity 
        onPress={() => handleAuthorize(item.id, item.name)}
        style={[
          styles.authorizeButton, 
          { backgroundColor: colors.button.primary }
        ]}
        activeOpacity={0.7}
      >
        <Text style={styles.authorizeButtonText}>Autoriser</Text>
      </TouchableOpacity>
    </View>
  );

  const renderEmptyList = () => (
    <View style={styles.emptyContainer}>
      <Icon 
        name="people-outline" 
        type="material" 
        size={64} 
        color={colors.state.empty} 
      />
      <Text style={[styles.emptyText, { color: colors.state.empty }]}>
        {users.length === 0 ? 'Aucun utilisateur trouvé' : 'Aucun résultat'}
      </Text>
      {users.length === 0 && (
        <Text style={[styles.emptySubtext, { color: colors.state.empty }]}>
          Seuls les utilisateurs inscrits apparaîtront ici
        </Text>
      )}
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar 
        barStyle={theme === 'light' ? 'dark-content' : 'light-content'}
        backgroundColor={colors.header.background}
      />

      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.header.background }]}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Icon 
            name="arrow-back" 
            type="material" 
            size={24} 
            color={colors.header.icon} 
          />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.header.text }]}>
          Gérer les autorisations
        </Text>
        <View style={styles.headerRight} />
      </View>

      {/* Search Bar */}
      <View style={[
        styles.searchContainer, 
        { 
          backgroundColor: colors.search.background,
          borderColor: colors.search.border
        }
      ]}>
        <Icon 
          name="search" 
          type="material" 
          size={20} 
          color={colors.search.icon} 
          style={styles.searchIcon}
        />
        <TextInput
          style={[
            styles.searchBar, 
            { 
              color: colors.search.text
            }
          ]} 
          placeholder="Rechercher un utilisateur..."
          placeholderTextColor={colors.search.placeholder}
          value={searchQuery}
          onChangeText={setSearchQuery}
          returnKeyType="search"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity 
            onPress={() => setSearchQuery('')}
            activeOpacity={0.7}
          >
            <Icon 
              name="close" 
              type="material" 
              size={20} 
              color={colors.search.icon} 
            />
          </TouchableOpacity>
        )}
      </View>

      {/* User Count */}
      {!isLoading && (
        <View style={styles.countContainer}>
          <Text style={[styles.countText, { color: colors.text.secondary }]}>
            {filteredUsers.length} utilisateur{filteredUsers.length > 1 ? 's' : ''} trouvé{filteredUsers.length > 1 ? 's' : ''}
          </Text>
        </View>
      )}

      {/* User List */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <Icon 
            name="refresh" 
            type="material" 
            size={32} 
            color={colors.state.loading} 
          />
          <Text style={[styles.loadingText, { color: colors.state.loading }]}>
            Chargement des utilisateurs...
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredUsers}
          renderItem={renderUserItem}
          keyExtractor={item => item.id}
          style={styles.userList}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={renderEmptyList}
          contentContainerStyle={filteredUsers.length === 0 ? { flex: 1 } : null}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
    textAlign: 'center',
  },
  headerRight: {
    width: 32,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 16,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchBar: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
  },
  countContainer: {
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  countText: {
    fontSize: 14,
    fontWeight: '500',
  },
  userList: {
    flex: 1,
    paddingHorizontal: 16,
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
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  userInfo: {
    flex: 1,
    marginRight: 12,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
  },
  authorizeButton: {
    color: '#1c0736ff',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    minWidth: 80,
    alignItems: 'center',
  },
  authorizeButtonText: {
    color: '#1c0736ff',
    fontSize: 14,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    fontSize: 16,
    marginTop: 12,
    fontWeight: '500',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 16,
    fontWeight: '500',
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
    opacity: 0.8,
  },
});

export default AuthorizeUserScreen;