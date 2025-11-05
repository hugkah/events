import React, { useContext, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { BootstrapColors } from '../constant/couleur';
import { Icon } from '@rneui/base';
import { stylesApp } from '../style/style';
import { Image } from 'expo-image';
import { ThemeContext } from '../context/ThemeContext';
import { lightTheme, darkTheme } from '../constant/theme';

// Import des dépendances Firebase (à ajouter si manquantes)
import { auth, db } from '../utils/mockFirebase';


type Evernement2Props = {
    id: string | number;
    image: string;
    nom: string;
    adresse: string;
    date: string;
    navigation: {
        navigate: (screen: string, params?: any) => void;
    };
    liked: boolean;
};

const Evernement2: React.FC<Evernement2Props> = ({ id, image, nom, adresse, date, navigation, liked }) => {
    const { theme } = useContext(ThemeContext);
    const currentTheme = theme === 'light' ? lightTheme : darkTheme;

    const [isLiked, setIsLiked] = useState(liked);
    const [isLoading, setIsLoading] = useState(false);

    const handleLike = async () => {
        // Vérification que l'utilisateur est connecté
        const user = auth?.currentUser;
        if (!user) {
            Alert.alert('Connexion requise', 'Veuillez vous connecter pour aimer un événement');
            return;
        }

        setIsLoading(true);

        try {
            const likeRef = db.collection("likes").doc(`${user.uid}_${id}`);

            if (isLiked) {
                // Unlike the event
                await likeRef.delete();
                setIsLiked(false);
            } else {
                // Like the event
                await likeRef.set({
                    userId: user.uid,
                    eventId: id,
                    createdAt: new Date()
                });
                setIsLiked(true);
            }
        } catch (error) {
            console.error('Erreur lors de la mise à jour du like:', error);
            Alert.alert('Erreur', 'Impossible de mettre à jour le like');
            // Revert the UI state in case of error
            setIsLiked(!isLiked);
        } finally {
            setIsLoading(false);
        }
    };

    const handleParticipate = () => {
        // Implémentation de la fonction de participation
        Alert.alert('Participation', 'Fonctionnalité de participation à implémenter');
    };

    const handlePress = () => {
        navigation.navigate('DetailsEvent', { eventId: id });
    };

    // Gestion des valeurs nulles ou undefined
    const safeNom = nom || 'Événement sans nom';
    const safeAdresse = adresse || 'Adresse non disponible';
    const safeDate = date || 'Date non spécifiée';

    const adresseAbrege = safeAdresse.length > 18 ? `${safeAdresse.substring(0, 18)}...` : safeAdresse;

    return (
        <TouchableOpacity 
            onPress={handlePress} 
            style={[styles.container, { backgroundColor: currentTheme.backgroundColor }]}
            activeOpacity={0.7}
        >
            <Image 
                source={image} 
                style={styles.image}
                contentFit="cover"
                transition={300}
            />
            <View style={styles.detailsContainer}>
                <Text style={[styles.date, { color: currentTheme.textColor }]}>{safeDate}</Text>
                <Text style={[styles.nom, { color: currentTheme.textColor }]} numberOfLines={2}>
                    {safeNom}
                </Text>
                <View style={styles.addressContainer}>
                    <Icon 
                        name="map-marker-radius" 
                        size={16} 
                        color="#555" 
                        type="material-community" 
                    />
                    <Text style={[styles.adresse, { color: currentTheme.textColor }]} numberOfLines={1}>
                        {adresseAbrege}
                    </Text>
                </View>
                <View style={styles.buttonsContainer}>
                    <TouchableOpacity 
                        style={[stylesApp.button, styles.participateButton]} 
                        onPress={handleParticipate}
                        disabled={isLoading}
                    >
                        <Text style={stylesApp.buttonText}>Participer</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                        onPress={handleLike} 
                        style={[
                            styles.likeButton, 
                            isLiked && styles.likedButton,
                            isLoading && styles.disabledButton
                        ]}
                        disabled={isLoading}
                    >
                        <Icon 
                            name={isLiked ? "heart" : "heart-o"} 
                            size={16} 
                            color={isLiked ? "white" : BootstrapColors.primary} 
                            type="font-awesome"  
                        />
                        <Text style={[styles.likeText, isLiked && styles.likedText]}>
                            {isLiked ? 'Aimé' : 'J\'aime'}
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    container: {
        borderColor: '#ccc',
        borderWidth: 1,
        width: '100%',
        marginTop: 10,
        backgroundColor: BootstrapColors.light,
        padding: 12,
        borderRadius: 15,
        marginRight: 10,
        flexDirection: 'row',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 3,
    },
    image: {
        width: '40%',
        height: 120,
        borderRadius: 10,
        marginRight: 12,
    },
    detailsContainer: {
        flex: 1,
        justifyContent: 'space-between',
    },
    nom: {
        fontSize: 16,
        fontWeight: 'bold',
        marginVertical: 4,
    },
    date: {
        fontSize: 14,
        opacity: 0.8,
        marginBottom: 4,
    },
    addressContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    adresse: {
        fontSize: 12,
        marginLeft: 4,
        opacity: 0.7,
    },
    buttonsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 8,
    },
    participateButton: {
        backgroundColor: BootstrapColors.primary,
        width: 100,
        marginRight: 8,
        paddingVertical: 6,
    },
    likeButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: BootstrapColors.primary,
        backgroundColor: 'transparent',
        minWidth: 80,
    },
    likedButton: {
        backgroundColor: BootstrapColors.primary,
        borderColor: BootstrapColors.primary,
    },
    disabledButton: {
        opacity: 0.6,
    },
    likeText: {
        marginLeft: 5,
        fontSize: 12,
        color: BootstrapColors.primary,
        fontWeight: '500',
    },
    likedText: {
        color: 'white',
    }
});

export default Evernement2;