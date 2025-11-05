import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  SafeAreaView,
  TextInput,
  Image,
  Modal,
} from 'react-native';
import { Avatar, Icon } from '@rneui/base';
import { BootstrapColors } from '../constant/couleur';
import { auth, db, storageRef as storage } from '../utils/mockFirebase';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { ThemeContext } from '../context/ThemeContext';
import { lightTheme, darkTheme } from '../constant/theme';

interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string | null;
  phoneNumber?: string;
  createdAt?: any;
  firstName?: string;
  lastName?: string;
  bio?: string;
}

const ProfileScreen = ({ navigation }: any) => {
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  const styles = getStyles(currentTheme);

  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [imageModalVisible, setImageModalVisible] = useState(false);
  const [formData, setFormData] = useState({
    displayName: '',
    firstName: '',
    lastName: '',
    bio: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      if (user) {
        await fetchUserData(user);
      } else {
        setUser(null);
        setLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  const fetchUserData = async (firebaseUser: any) => {
    try {
      const userData: UserProfile = { uid: firebaseUser.uid, displayName: firebaseUser.displayName || '', email: firebaseUser.email, photoURL: firebaseUser.photoURL, phoneNumber: firebaseUser.phoneNumber };
      const userDoc = await db.collection('users').doc(firebaseUser.uid).get();
      if (userDoc.exists) {
        const additionalData = userDoc.data();
        userData.firstName = additionalData.firstName;
        userData.lastName = additionalData.lastName;
        userData.bio = additionalData.bio;
        userData.createdAt = additionalData.createdAt;
      }
      setUser(userData);
      setFormData({ displayName: userData.displayName || '', firstName: userData.firstName || '', lastName: userData.lastName || '', bio: userData.bio || '', currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      console.error('Error fetching user data:', error);
      Alert.alert('Erreur', 'Impossible de charger les données du profil');
    } finally {
      setLoading(false);
    }
  };

  const handleImagePicker = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission requise', 'Désolé, nous avons besoin de la permission d\'accéder à votre galerie pour changer la photo de profil.');
      return;
    }
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [1, 1], quality: 0.8 });
      if (!result.canceled && result.assets && result.assets[0].uri) {
        setSelectedImage(result.assets[0].uri);
        setImageModalVisible(true);
      }
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de sélectionner une image');
    }
  };

  const handleValidateImage = async () => {
    if (selectedImage) {
      await uploadProfileImage(selectedImage);
      setImageModalVisible(false);
    }
  };

  const uploadProfileImage = async (uri: string) => {
    if (!user) return;
    setUploading(true);
    try {
      const response = await fetch(uri);
      const blob = await response.blob();
      const storageRef = storage.ref(`profileImages/${user.uid}`);
      const snapshot = await storageRef.put(blob);
      const downloadURL = await snapshot.ref.getDownloadURL();
      // await auth.currentUser!.updateProfile({ photoURL: downloadURL });
      await db.collection('users').doc(user.uid).update({ photoURL: downloadURL, updatedAt: new Date() });
      setUser(prev => prev ? { ...prev, photoURL: downloadURL } : null);
      setSelectedImage(null);
      Alert.alert('Succès', 'Photo de profil mise à jour avec succès!');
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de mettre à jour la photo de profil');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    try {
      // await auth.currentUser!.updateProfile({ displayName: formData.displayName });
      await db.collection('users').doc(user.uid).update({ firstName: formData.firstName, lastName: formData.lastName, bio: formData.bio, updatedAt: new Date() });
      setUser(prev => prev ? { ...prev, displayName: formData.displayName, firstName: formData.firstName, lastName: formData.lastName, bio: formData.bio } : null);
      setEditing(false);
      Alert.alert('Succès', 'Profil mis à jour avec succès!');
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de mettre à jour le profil');
    }
  };

  const handleChangePassword = async () => {
    // ... (logic)
  };

  const handleSignOut = () => {
    // ... (logic)
  };

  if (loading) {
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
            <View style={styles.errorContainer}>
                <Icon name="account-off" type="material-community" size={60} color={currentTheme.textColor} style={{opacity: 0.7}}/>
                <Text style={styles.errorTitle}>Non connecté</Text>
                <Text style={styles.errorText}>Veuillez vous connecter pour accéder à votre profil</Text>
                <TouchableOpacity style={styles.loginButton} onPress={() => router.replace('/(auth)/login')}> 
                    <Text style={styles.loginButtonText}>Se connecter</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
        <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
                <Icon name="arrow-left" type="material-community" color={currentTheme.headerTextColor} size={24} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Mon Profil</Text>
            <TouchableOpacity style={styles.editButton} onPress={() => setEditing(!editing)}>
                <Text style={styles.editButtonText}>{editing ? 'Annuler' : 'Modifier'}</Text>
            </TouchableOpacity>
        </View>

        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
            <View style={styles.section}>
                <View style={styles.avatarContainer}>
                    <Avatar size={120} rounded source={{ uri: user.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.displayName || user.email)}&background=0D8ABC&color=fff` }} containerStyle={styles.avatar} />
                    <TouchableOpacity style={styles.changePhotoButton} onPress={handleImagePicker} disabled={uploading}>
                        {uploading ? <ActivityIndicator size="small" color={BootstrapColors.light} /> : <Icon name="camera" type="material-community" size={20} color={BootstrapColors.light} />}
                    </TouchableOpacity>
                </View>
                <Text style={styles.userName}>{user.displayName || 'Utilisateur'}</Text>
                <Text style={styles.userEmail}>{user.email}</Text>
                {user.createdAt && <Text style={styles.memberSince}>Membre depuis {user.createdAt.toDate().toLocaleDateString('fr-FR')}</Text>}
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Informations personnelles</Text>
                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Nom d'affichage</Text>
                    {editing ? <TextInput style={styles.input} value={formData.displayName} onChangeText={(text) => setFormData(p => ({...p, displayName: text}))} placeholder="Votre nom d'affichage"/> : <Text style={styles.infoText}>{user.displayName || 'Non défini'}</Text>}
                </View>
                <View style={styles.row}>
                    <View style={[styles.inputGroup, { flex: 1 }]}>
                        <Text style={styles.label}>Prénom</Text>
                        {editing ? <TextInput style={styles.input} value={formData.firstName} onChangeText={(text) => setFormData(p => ({...p, firstName: text}))} placeholder="Votre prénom"/> : <Text style={styles.infoText}>{user.firstName || 'Non défini'}</Text>}
                    </View>
                    <View style={styles.spacer} />
                    <View style={[styles.inputGroup, { flex: 1 }]}>
                        <Text style={styles.label}>Nom</Text>
                        {editing ? <TextInput style={styles.input} value={formData.lastName} onChangeText={(text) => setFormData(p => ({...p, lastName: text}))} placeholder="Votre nom"/> : <Text style={styles.infoText}>{user.lastName || 'Non défini'}</Text>}
                    </View>
                </View>
                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Bio</Text>
                    {editing ? <TextInput style={[styles.input, styles.textArea]} value={formData.bio} onChangeText={(text) => setFormData(p => ({...p, bio: text}))} placeholder="Décrivez-vous en quelques mots..." multiline/> : <Text style={styles.infoText}>{user.bio || 'Aucune bio'}</Text>}
                </View>
                {editing && <TouchableOpacity style={styles.saveButton} onPress={handleSaveProfile}><Text style={styles.saveButtonText}>Enregistrer les modifications</Text></TouchableOpacity>}
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Sécurité</Text>
                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Mot de passe actuel</Text>
                    <TextInput style={styles.input} value={formData.currentPassword} onChangeText={(text) => setFormData(p => ({...p, currentPassword: text}))} placeholder="Entrez votre mot de passe actuel" secureTextEntry/>
                </View>
                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Nouveau mot de passe</Text>
                    <TextInput style={styles.input} value={formData.newPassword} onChangeText={(text) => setFormData(p => ({...p, newPassword: text}))} placeholder="Entrez le nouveau mot de passe" secureTextEntry/>
                </View>
                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Confirmer le mot de passe</Text>
                    <TextInput style={styles.input} value={formData.confirmPassword} onChangeText={(text) => setFormData(p => ({...p, confirmPassword: text}))} placeholder="Confirmez le nouveau mot de passe" secureTextEntry/>
                </View>
                <TouchableOpacity style={styles.changePasswordButton} onPress={handleChangePassword}><Text style={styles.changePasswordButtonText}>Changer le mot de passe</Text></TouchableOpacity>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Actions</Text>
                <TouchableOpacity style={styles.actionButton} onPress={handleSignOut}><Icon name="logout" type="material-community" color={BootstrapColors.danger} size={20} /><Text style={[styles.actionButtonText, { color: BootstrapColors.danger }]}>Se déconnecter</Text></TouchableOpacity>
                <TouchableOpacity style={[styles.actionButton, { marginTop: 10 }]} onPress={() => Alert.alert('Suppression de compte', 'Cette fonctionnalité sera disponible prochainement.')}><Icon name="delete" type="material-community" color={currentTheme.textColor} style={{opacity: 0.7}} size={20} /><Text style={[styles.actionButtonText, { color: currentTheme.textColor, opacity: 0.7 }]}>Supprimer le compte</Text></TouchableOpacity>
            </View>
        </ScrollView>

        <Modal visible={imageModalVisible} transparent={true} animationType="slide" onRequestClose={() => setImageModalVisible(false)}>
            <View style={styles.modalContainer}>
                <View style={styles.modalContent}>
                    <Text style={styles.modalTitle}>Confirmer la photo</Text>
                    <View style={styles.imagePreviewContainer}>
                        {selectedImage && <Image source={{ uri: selectedImage }} style={styles.imagePreview} resizeMode="cover"/>}
                    </View>
                    <Text style={styles.modalText}>Voulez-vous utiliser cette photo comme photo de profil ?</Text>
                    <View style={styles.modalButtons}>
                        <TouchableOpacity style={[styles.modalButton, styles.cancelButton]} onPress={() => setImageModalVisible(false)}><Text style={styles.cancelButtonText}>Annuler</Text></TouchableOpacity>
                        <TouchableOpacity style={[styles.modalButton, styles.validateButton]} onPress={handleValidateImage} disabled={uploading}>
                            {uploading ? <ActivityIndicator size="small" color={BootstrapColors.light} /> : <Text style={styles.validateButtonText}>Valider</Text>}
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    </SafeAreaView>
  );
};

const getStyles = (currentTheme: any) => StyleSheet.create({
    container: { flex: 1, backgroundColor: currentTheme.backgroundColor },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    loadingText: { marginTop: 15, fontSize: 16, color: currentTheme.textColor },
    errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
    errorTitle: { fontSize: 20, fontWeight: 'bold', color: currentTheme.textColor, opacity: 0.8, marginTop: 20, marginBottom: 10 },
    errorText: { fontSize: 16, color: currentTheme.textColor, opacity: 0.7, textAlign: 'center', marginBottom: 20 },
    loginButton: { backgroundColor: BootstrapColors.primary, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 8 },
    loginButtonText: { color: BootstrapColors.light, fontSize: 16, fontWeight: 'bold' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 15, backgroundColor: currentTheme.headerColor, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 },
    backButton: { padding: 8, marginTop:20, borderRadius: 25, backgroundColor: 'rgba(255, 255, 255, 0.2)' },
    headerTitle: { fontSize: 18, fontWeight: 'bold', color: currentTheme.headerTextColor, marginTop:20 },
    editButton: { padding: 8, marginTop:20 },
    editButtonText: { color: currentTheme.headerTextColor, fontSize: 14, fontWeight: '600' },
    scrollView: { flex: 1 },
    section: { backgroundColor: currentTheme.cardBackground, marginHorizontal: 20, marginTop: 20, padding: 20, borderRadius: 16, alignItems: 'center' },
    avatarContainer: { position: 'relative', marginBottom: 15 },
    avatar: { borderWidth: 3, borderColor: BootstrapColors.primary },
    changePhotoButton: { position: 'absolute', bottom: 5, right: 5, backgroundColor: BootstrapColors.primary, width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: currentTheme.cardBackground },
    userName: { fontSize: 24, fontWeight: 'bold', color: currentTheme.textColor, marginBottom: 5, textAlign: 'center' },
    userEmail: { fontSize: 16, color: currentTheme.textColor, opacity: 0.7, marginBottom: 5, textAlign: 'center' },
    memberSince: { fontSize: 14, color: currentTheme.textColor, opacity: 0.6, fontStyle: 'italic' },
    sectionTitle: { fontSize: 18, fontWeight: 'bold', color: currentTheme.textColor, marginBottom: 20, alignSelf: 'flex-start' },
    inputGroup: { marginBottom: 16, width: '100%' },
    label: { fontSize: 14, fontWeight: '600', color: currentTheme.textColor, marginBottom: 6 },
    input: { backgroundColor: currentTheme.backgroundColor, borderWidth: 1, borderColor: currentTheme.borderColor, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: currentTheme.textColor },
    textArea: { height: 80, textAlignVertical: 'top' },
    infoText: { fontSize: 16, color: currentTheme.textColor, paddingVertical: 8 },
    row: { flexDirection: 'row', justifyContent: 'space-between', width: '100%' },
    spacer: { width: 12 },
    saveButton: { backgroundColor: BootstrapColors.success, paddingVertical: 14, borderRadius: 10, alignItems: 'center', marginTop: 10, width: '100%' },
    saveButtonText: { color: BootstrapColors.light, fontSize: 16, fontWeight: 'bold' },
    changePasswordButton: { backgroundColor: BootstrapColors.warning, paddingVertical: 14, borderRadius: 10, alignItems: 'center', marginTop: 10, width: '100%' },
    changePasswordButtonText: { color: BootstrapColors.black, fontSize: 16, fontWeight: 'bold' },
    actionButton: { flexDirection: 'row', alignItems: 'center', padding: 15, backgroundColor: currentTheme.backgroundColor, borderRadius: 10, borderWidth: 1, borderColor: currentTheme.borderColor },
    actionButtonText: { fontSize: 16, fontWeight: '600', marginLeft: 10 },
    modalContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0, 0, 0, 0.5)' },
    modalContent: { backgroundColor: currentTheme.cardBackground, borderRadius: 20, padding: 25, width: '90%', alignItems: 'center' },
    modalTitle: { fontSize: 20, fontWeight: 'bold', color: currentTheme.textColor, marginBottom: 15 },
    imagePreviewContainer: { width: 200, height: 200, borderRadius: 100, overflow: 'hidden', marginVertical: 15, borderWidth: 3, borderColor: BootstrapColors.primary },
    imagePreview: { width: '100%', height: '100%' },
    modalText: { fontSize: 16, color: currentTheme.textColor, opacity: 0.8, textAlign: 'center', marginBottom: 20 },
    modalButtons: { flexDirection: 'row', justifyContent: 'space-between', width: '100%' },
    modalButton: { flex: 1, paddingVertical: 12, borderRadius: 10, alignItems: 'center', marginHorizontal: 5 },
    cancelButton: { backgroundColor: BootstrapColors.secondary },
    validateButton: { backgroundColor: BootstrapColors.success },
    cancelButtonText: { color: BootstrapColors.light, fontSize: 16, fontWeight: 'bold' },
    validateButtonText: { color: BootstrapColors.light, fontSize: 16, fontWeight: 'bold' },
});

export default ProfileScreen;