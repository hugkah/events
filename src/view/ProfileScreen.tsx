import { Avatar, Icon } from '@rneui/base';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useContext, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BootstrapColors } from '../constant/couleur';
import { darkTheme, lightTheme } from '../constant/theme';
import { useAuth } from '../context/AuthContext';
import { ThemeContext } from '../context/ThemeContext';
import { useUserProfile } from '../hooks/useUserProfile';
import * as authService from '../services/authService';
import userService from '../services/userService';

const ProfileScreen = ({ navigation }: any) => {
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  const insets = useSafeAreaInsets();
  const styles = getStyles(currentTheme, insets);
  const { user, loading: userLoading, refreshProfile } = useUserProfile();
  const { signOut: authSignOut } = useAuth();
  
  const router = useRouter();
  const [uploading, setUploading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [imageModalVisible, setImageModalVisible] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (user) {
      setFormData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
    }
  }, [user]);

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, []);

  const handleImagePicker = async () => {
    console.log('handleImagePicker: Camera icon pressed.');
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission requise', 'Désolé, nous avons besoin de la permission d\'accéder à votre galerie pour changer la photo de profil.');
      return;
    }
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ 
        mediaTypes: ImagePicker.MediaTypeOptions.Images, 
        allowsEditing: true, 
        aspect: [1, 1], 
        quality: 0.8 
      });
      if (!result.canceled && result.assets && result.assets[0].uri) {
        setSelectedImage(result.assets[0].uri);
        setImageModalVisible(true);
      }
    } catch (error) {
      console.error('handleImagePicker error', error);
      Alert.alert('Erreur', 'Impossible de sélectionner une image');
    }
  };

  const handleValidateImage = async () => {
    if (selectedImage) {
      await uploadProfileImage(selectedImage);
    }
  };

  const uploadProfileImage = async (uri: string) => {
    if (!user) return;
    setUploading(true);
    try {
      const formData = new FormData();
      const filename = uri.split('/').pop()!;
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : `image`;
      
      formData.append('photo', { uri, name: filename, type } as any);

      await userService.uploadProfileImage(user.id, formData);
      
      refreshProfile();
      setImageModalVisible(false);
      setSelectedImage(null);
      Alert.alert('Succès', 'Votre photo de profil a été mise à jour.');
    } catch (error) {
      console.error('uploadProfileImage error', error);
      Alert.alert('Erreur', 'Impossible de mettre à jour la photo de profil.');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    try {
      await userService.updateUserProfile(user.id, { 
        first_name: formData.firstName, 
        last_name: formData.lastName 
      });
      Alert.alert('Succès', 'Votre profil a été mis à jour.');
      refreshProfile();
      setEditing(false);
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de mettre à jour le profil.');
      console.error('handleSaveProfile error', error);
    }
  };

  const handleChangePassword = async () => {
    if (!user) return;
    const { currentPassword, newPassword, confirmPassword } = formData;

    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs de mot de passe.');
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert('Erreur', 'Le nouveau mot de passe et la confirmation ne correspondent pas.');
      return;
    }

    if (newPassword.length < 6) {
      Alert.alert('Erreur', 'Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }

    try {
      await authService.changePassword(user.id, currentPassword, newPassword);
      Alert.alert('Succès', 'Votre mot de passe a été modifié.');
      setFormData(p => ({ ...p, currentPassword: '', newPassword: '', confirmPassword: '' }));
      setShowPasswordForm(false);
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de modifier le mot de passe.');
      console.error('handleChangePassword error', error);
    }
  };

  const handleSignOut = async () => {
    Alert.alert(
      'Se déconnecter',
      'Êtes-vous sûr de vouloir vous déconnecter ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Déconnexion',
          style: 'destructive',
          onPress: async () => {
            try {
              await authSignOut();
              router.replace('/(auth)/login');
            } catch (error) {
              console.error('logout error', error);
            }
          },
        },
      ]
    );
  };

  const handleDeleteAccount = async () => {
    if (!user) return;
  
    Alert.alert(
      'Supprimer le compte',
      'Êtes-vous sûr de vouloir supprimer votre compte ? Cette action est irréversible.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await userService.deleteAccount(user.id);
              Alert.alert('Succès', 'Votre compte a été supprimé.');
              handleSignOut();
            } catch (error) {
              Alert.alert('Erreur', 'Impossible de supprimer le compte.');
              console.error('handleDeleteAccount error', error);
            }
          },
        },
      ]
    );
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  if (userLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={BootstrapColors.primary} />
          <Text style={styles.loadingText}>Chargement du profil...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Utilisateur non trouvé.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      {/* SafeAreaView pour la zone sûre en haut */}
      <SafeAreaView style={{ backgroundColor: currentTheme.headerColor }} />
      
      {/* Header fixe avec bordures arrondies visibles */}
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" type="material-community" color={currentTheme.headerTextColor} size={24} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: currentTheme.headerTextColor }]}>Profil</Text>
        <TouchableOpacity style={styles.editButton} onPress={() => setEditing(!editing)}>
          <Icon name={editing ? "check" : "pencil"} type="material-community" color={currentTheme.headerTextColor} size={24} />
        </TouchableOpacity>
      </View>

      {/* Contenu scrollable */}
      <ScrollView 
        style={styles.scrollView} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
          {/* Carte de profil circulaire */}
          <View style={styles.profileCard}>
            <TouchableOpacity onPress={handleImagePicker} style={styles.avatarContainer}>
              <Avatar
                size={120}
                rounded
                source={user.photo_url ? { uri: user.photo_url } : require('../img/paster.jpg')}
                containerStyle={styles.avatar}
              >
                <View style={styles.cameraIconContainer}>
                  <Icon name="camera" type="material-community" color="#FFFFFF" size={20} />
                </View>
              </Avatar>
            </TouchableOpacity>
            
            <View style={styles.profileInfo}>
              {editing ? (
                <>
                  {/* Champ Prénom avec contour */}
                  <View style={styles.inputContainer}>
                    <TextInput
                      style={[styles.input, styles.nameInput]}
                      placeholder="Prénom"
                      placeholderTextColor={currentTheme.textColor}
                      value={formData.firstName}
                      onChangeText={(text) => setFormData({ ...formData, firstName: text })}
                    />
                  </View>
                  
                  {/* Champ Nom avec contour */}
                  <View style={styles.inputContainer}>
                    <TextInput
                      style={[styles.input, styles.nameInput]}
                      placeholder="Nom"
                      placeholderTextColor={currentTheme.textColor}
                      value={formData.lastName}
                      onChangeText={(text) => setFormData({ ...formData, lastName: text })}
                    />
                  </View>
                  
                  <TouchableOpacity 
                    style={styles.saveProfileButton} 
                    onPress={handleSaveProfile}
                  >
                    <Text style={styles.saveProfileButtonText}>Enregistrer</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <Text style={styles.name}>
                    {user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : user.email}
                  </Text>
                  <Text style={styles.email}>{user.email}</Text>
                  {user.createdAt && (
                    <View style={styles.joinedContainer}>
                      <Icon name="calendar" type="material-community" size={14} color={currentTheme.textColor} />
                      <Text style={styles.joinedText}>
                        Membre depuis {formatDate(user.createdAt)}
                      </Text>
                    </View>
                  )}
                </>
              )}
            </View>
          </View>

          {/* Section Sécurité - Style carte arrondie */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionIconContainer}>
                <Icon name="shield-check" type="material-community" color={BootstrapColors.primary} size={22} />
              </View>
              <Text style={styles.sectionTitle}>Sécurité</Text>
            </View>
            
            {!showPasswordForm ? (
              <View style={styles.securityOverview}>
                <Text style={styles.securityDescription}>
                  Protégez votre compte avec un mot de passe sécurisé
                </Text>
                <TouchableOpacity
                  style={styles.primaryActionButton}
                  onPress={() => setShowPasswordForm(true)}
                >
                  <LinearGradient
                    colors={[BootstrapColors.primary, BootstrapColors.info]}
                    style={StyleSheet.absoluteFill}
                  />
                  <Icon name="key" type="material-community" color="#FFFFFF" size={20} />
                  <Text style={styles.primaryActionButtonText}>Changer le mot de passe</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.passwordForm}>
                <View style={styles.formHeader}>
                  <TouchableOpacity
                    style={styles.backButtonSmall}
                    onPress={() => setShowPasswordForm(false)}
                  >
                    <Icon name="arrow-left" type="material-community" size={20} color={currentTheme.textColor} />
                  </TouchableOpacity>
                  <Text style={styles.formTitle}>Nouveau mot de passe</Text>
                </View>
                
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Mot de passe actuel</Text>
                  <View style={styles.inputContainer}>
                    <TextInput
                      style={styles.input}
                      placeholder="Entrez votre mot de passe actuel"
                      placeholderTextColor={currentTheme.textColor}
                      secureTextEntry
                      value={formData.currentPassword}
                      onChangeText={(text) => setFormData({ ...formData, currentPassword: text })}
                    />
                  </View>
                </View>
                
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Nouveau mot de passe</Text>
                  <View style={styles.inputContainer}>
                    <TextInput
                      style={styles.input}
                      placeholder="Entrez le nouveau mot de passe"
                      placeholderTextColor={currentTheme.textColor}
                      secureTextEntry
                      value={formData.newPassword}
                      onChangeText={(text) => setFormData({ ...formData, newPassword: text })}
                    />
                  </View>
                </View>
                
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Confirmer le mot de passe</Text>
                  <View style={styles.inputContainer}>
                    <TextInput
                      style={styles.input}
                      placeholder="Confirmez le nouveau mot de passe"
                      placeholderTextColor={currentTheme.textColor}
                      secureTextEntry
                      value={formData.confirmPassword}
                      onChangeText={(text) => setFormData({ ...formData, confirmPassword: text })}
                    />
                  </View>
                </View>
                
                <TouchableOpacity
                  style={styles.saveButton}
                  onPress={handleChangePassword}
                >
                  <LinearGradient
                    colors={[BootstrapColors.success, '#28a745']}
                    style={styles.saveButtonGradient}
                  >
                    <Text style={styles.saveButtonText}>Mettre à jour</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Section Actions - Style liste moderne */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionIconContainer}>
                <Icon name="cog" type="material-community" color={BootstrapColors.primary} size={22} />
              </View>
              <Text style={styles.sectionTitle}>Paramètres</Text>
            </View>
            
            <View style={styles.actionsList}>
              <TouchableOpacity 
                style={styles.actionItem}
                onPress={handleSignOut}
              >
                <View style={[styles.actionIconContainer, { backgroundColor: 'rgba(255, 59, 48, 0.1)' }]}>
                  <Icon name="logout" type="material-community" color="#FF3B30" size={20} />
                </View>
                <View style={styles.actionContent}>
                  <Text style={styles.actionTitle}>Se déconnecter</Text>
                  <Text style={styles.actionDescription}>Déconnectez-vous de votre compte</Text>
                </View>
                <Icon name="chevron-right" type="material-community" color={currentTheme.textColor} size={20} />
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.actionItem}
                onPress={handleDeleteAccount}
              >
                <View style={[styles.actionIconContainer, { backgroundColor: 'rgba(255, 59, 48, 0.1)' }]}>
                  <Icon name="delete-outline" type="material-community" color="#FF3B30" size={20} />
                </View>
                <View style={styles.actionContent}>
                  <Text style={styles.actionTitle}>Supprimer le compte</Text>
                  <Text style={styles.actionDescription}>Action irréversible</Text>
                </View>
                <Icon name="chevron-right" type="material-community" color="#FF3B30" size={20} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Section Infos App - Style badge */}
          <View style={styles.infoBadge}>
            <Icon name="information-outline" type="material-community" color={currentTheme.textColor} size={16} />
            <Text style={styles.infoText}>Version 1.0.0</Text>
          </View>
        </Animated.View>
      </ScrollView>

      {/* Modal Image Preview */}
      <Modal
        visible={imageModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setImageModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: currentTheme.cardBackground }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: currentTheme.textColor }]}>
                Prévisualisation
              </Text>
              <TouchableOpacity onPress={() => setImageModalVisible(false)}>
                <Icon name="close" type="material-community" color={currentTheme.textColor} size={24} />
              </TouchableOpacity>
            </View>
            
            {selectedImage && (
              <Image source={{ uri: selectedImage }} style={styles.modalImage} />
            )}
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonSecondary]}
                onPress={() => setImageModalVisible(false)}
                disabled={uploading}
              >
                <Text style={[styles.modalButtonText, { color: BootstrapColors.secondary }]}>
                  Annuler
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonPrimary]}
                onPress={handleValidateImage}
                disabled={uploading}
              >
                {uploading ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={[styles.modalButtonText, { color: '#FFFFFF' }]}>
                    Utiliser cette photo
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const getStyles = (currentTheme: any, insets: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: currentTheme.backgroundColor,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: currentTheme.textColor,
  },
  // Header fixe - Structure modifiée
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: currentTheme.headerColor,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    minHeight: 60,
    // Ombre pour mieux voir les bordures arrondies
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    // Important: Pour que les bordures arrondies soient visibles
    overflow: 'hidden',
  },
  backButton: {
    padding: 8,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  editButton: {
    padding: 8,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 30,
  },
  // Profile Card - Circular design
  profileCard: {
    alignItems: 'center',
    marginBottom: 30,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 20,
  },
  avatar: {
    borderWidth: 4,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 15,
    elevation: 10,
  },
  cameraIconContainer: {
    position: 'absolute',
    bottom: 5,
    right: 5,
    backgroundColor: BootstrapColors.primary,
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  profileInfo: {
    alignItems: 'center',
    width: '100%',
  },
  name: {
    fontSize: 24,
    fontWeight: '800',
    color: currentTheme.textColor,
    marginBottom: 5,
    textAlign: 'center',
  },
  email: {
    fontSize: 16,
    color: currentTheme.textColor,
    marginBottom: 10,
    textAlign: 'center',
  },
  joinedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 5,
    backgroundColor: 'rgba(0, 122, 255, 0.08)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  joinedText: {
    fontSize: 12,
    color: currentTheme.textColor,
    marginLeft: 5,
    fontWeight: '500',
  },
  // Conteneur pour les inputs avec contour
  inputContainer: {
    width: '80%',
    marginBottom: 15,
    borderWidth: 2,
    borderColor: BootstrapColors.primary,
    borderRadius: 12,
    backgroundColor: currentTheme.inputBackground,
    overflow: 'hidden',
  },
  input: {
    fontSize: 16,
    color: currentTheme.textColor,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  nameInput: {
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '600',
  },
  saveProfileButton: {
    marginTop: 10,
    backgroundColor: BootstrapColors.primary,
    paddingHorizontal: 25,
    paddingVertical: 12,
    borderRadius: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  saveProfileButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  // Section Card - Rounded card design
  sectionCard: {
    backgroundColor: currentTheme.cardBackground,
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
    borderWidth: 1,
    borderColor: currentTheme.borderColor,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  sectionIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: currentTheme.textColor,
  },
  // Security Section
  securityOverview: {
    alignItems: 'center',
  },
  securityDescription: {
    fontSize: 14,
    color: currentTheme.textColor,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  primaryActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 15,
    overflow: 'hidden',
    paddingHorizontal: 25,
    paddingVertical: 15,
    width: '100%',
    justifyContent: 'center',
  },
  primaryActionButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 10,
  },
  // Password Form
  passwordForm: {
    paddingTop: 10,
  },
  formHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  backButtonSmall: {
    padding: 5,
    marginRight: 10,
  },
  formTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: currentTheme.textColor,
  },
  inputGroup: {
    marginBottom: 15,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: currentTheme.textColor,
    marginBottom: 8,
  },
  saveButton: {
    marginTop: 10,
    borderRadius: 15,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  saveButtonGradient: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  // Actions List
  actionsList: {
    marginTop: 5,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: currentTheme.borderColor,
  },
  actionIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  actionContent: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: currentTheme.textColor,
    marginBottom: 4,
  },
  actionDescription: {
    fontSize: 12,
    color: currentTheme.textColor,
  },
  // Info Badge
  infoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: currentTheme.inputBackground,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    alignSelf: 'center',
    marginTop: 10,
  },
  infoText: {
    fontSize: 12,
    color: currentTheme.textColor,
    marginLeft: 8,
    fontWeight: '500',
  },
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    borderRadius: 25,
    overflow: 'hidden',
    padding: 0,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: currentTheme.borderColor,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  modalImage: {
    width: '100%',
    height: 300,
  },
  modalButtons: {
    flexDirection: 'row',
    padding: 20,
  },
  modalButton: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  modalButtonSecondary: {
    backgroundColor: currentTheme.inputBackground,
  },
  modalButtonPrimary: {
    backgroundColor: BootstrapColors.primary,
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});

export default ProfileScreen;